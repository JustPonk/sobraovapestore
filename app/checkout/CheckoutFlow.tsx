'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, ArrowRight, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'

import {
	createAddress,
	deleteAddress,
	getCurrentCart,
	listUserAddressesServer,
	placeOrderWithYape,
	type CartPayload,
} from '@/app/actions'
import PurchaseSteps from '@/app/components/purchaseSteps/purchaseSteps'
import { useRecaptcha } from '@/app/hooks/useRecaptcha'
import { clearStoredCart } from '@/app/locale/store/cartStorage'
import { CHECKOUT_FIELDS, checkoutErrors, normalizePhone, PAY_HOURS, type CheckoutField, type ContactData } from '@/utils/checkout'
import { getRecaptchaSiteKey, MAX_ADDRESSES_PER_USER } from '@/utils/supabase/config'
import { getPeruDistricts, getPeruProvinces, PERU_DEPARTMENTS } from '@/utils/ubigeo/peru'
import OrderSummary from './OrderSummary'

interface UserAddress {
	id: string
	full_name: string
	phone: string
	department: string
	province: string
	district: string
	line1: string
	line2: string | null
	reference: string | null
	is_default: boolean
}

interface Props {
	initialCart: CartPayload
	initialAddresses: UserAddress[]
	accountEmail: string | null
}

const RECAPTCHA_SITE_KEY = (() => {
	try {
		return getRecaptchaSiteKey()
	} catch {
		return null
	}
})()

async function captchaToken(): Promise<string | null> {
	const captcha = window.grecaptcha
	if (!RECAPTCHA_SITE_KEY || !captcha) return null
	await new Promise<void>((resolve) => captcha.ready(resolve))
	return captcha.execute(RECAPTCHA_SITE_KEY, { action: 'place_order' }).catch(() => null)
}

/** Lo escrito se guarda en esta pestaña: una recarga no obliga a empezar de nuevo. */
const DRAFT_KEY = 'sobrao-checkout'
const EMPTY: ContactData = { email: '', phone: '', full_name: '', department: '', province: '', district: '', line1: '', reference: '' }

const card = 'rounded-3xl bg-white p-5 shadow-[0_14px_36px_rgba(31,42,155,0.1)] sm:p-6'
const heading = 'text-2xl uppercase leading-none text-[#0e0c33]'
const primary =
	'inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#2b1f97] px-6 py-3 text-lg font-bold! text-white! transition hover:bg-[#0e0c33] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2b1f97] disabled:opacity-60'
const input =
	'w-full min-h-12 rounded-xl border border-[#2b1f97]/25 bg-white px-4 text-base text-[#0e0c33] outline-none transition placeholder:text-slate-500 focus:border-[#2b1f97] focus:ring-4 focus:ring-[#2b1f97]/15 disabled:bg-slate-100 disabled:text-slate-500 aria-invalid:border-rose-600 aria-invalid:bg-rose-50'

function Field({ name, label, error, wide, children }: { name: string; label: string; error?: string; wide?: boolean; children: ReactNode }) {
	return (
		<div className={wide ? 'sm:col-span-6' : name === 'email' || name === 'phone' ? 'sm:col-span-3' : 'sm:col-span-2'}>
			<label htmlFor={`campo-${name}`} className="mb-1.5 block font-bold text-[#0e0c33]">{label}</label>
			{children}
			{error ? <p id={`error-${name}`} className="mt-1.5 text-sm font-medium text-rose-700">{error}</p> : null}
		</div>
	)
}

export default function CheckoutFlow({ initialCart, initialAddresses, accountEmail }: Props) {
	const router = useRouter()
	const topRef = useRef<HTMLDivElement>(null)
	const [step, setStep] = useState<'datos' | 'revisar'>('datos')
	const [cart, setCart] = useState(initialCart)
	const [addresses, setAddresses] = useState(initialAddresses)
	const [addressId, setAddressId] = useState<string | null>((initialAddresses.find((a) => a.is_default) ?? initialAddresses[0])?.id ?? null)
	const [data, setData] = useState<ContactData>({ ...EMPTY, email: accountEmail ?? '' })
	const [consent, setConsent] = useState({ terms: false, privacy: false })
	const [save, setSave] = useState(true)
	/** Los avisos salen recién al intentar seguir, no mientras se escribe. */
	const [checked, setChecked] = useState(false)
	const [busy, setBusy] = useState<'datos' | 'pedido' | null>(null)
	const [error, setError] = useState<string | null>(null)
	useRecaptcha(RECAPTCHA_SITE_KEY)

	const saved = addresses.find((address) => address.id === addressId) ?? null
	const contact: ContactData = saved
		? { ...saved, email: accountEmail ?? '', line1: [saved.line1, saved.line2].filter(Boolean).join(' · '), reference: saved.reference ?? '' }
		: data
	const errors = saved ? {} : checkoutErrors(data, accountEmail ? null : consent)
	const shown = checked ? errors : {}
	const pending = Object.keys(errors).length
	const canSave = Boolean(accountEmail) && addresses.length < MAX_ADDRESSES_PER_USER

	useEffect(() => {
		// El carrito pudo cambiar en otra pestaña después de abrir esta página.
		const timer = window.setTimeout(() => {
			try {
				const draft = JSON.parse(window.sessionStorage.getItem(DRAFT_KEY) ?? 'null') as Partial<ContactData> | null
				if (draft) setData((current) => ({ ...current, ...draft, email: draft.email || current.email }))
			} catch {
				// Sin almacenamiento se empieza en blanco.
			}
			if (!initialCart.lines.length) void getCurrentCart().then(setCart)
		})
		return () => window.clearTimeout(timer)
	}, [initialCart])

	const update = (change: Partial<ContactData>) => {
		const next = { ...data, ...change }
		setData(next)
		try {
			window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next))
		} catch {
			// No es indispensable.
		}
	}
	const goTo = (next: 'datos' | 'revisar') => {
		setStep(next)
		setError(null)
		window.setTimeout(() => {
			window.scrollTo({ top: 0, behavior: 'instant' })
			topRef.current?.focus({ preventScroll: true })
		})
	}
	const props = (name: CheckoutField) => ({
		id: `campo-${name}`,
		'data-campo': name,
		'aria-required': true,
		'aria-invalid': shown[name] ? true : undefined,
		'aria-describedby': shown[name] ? `error-${name}` : undefined,
	})
	const text = (name: Exclude<CheckoutField, 'terms' | 'privacy'>) => ({
		...props(name),
		value: data[name],
		className: input,
		onChange: (event: { target: { value: string } }) => update({ [name]: event.target.value }),
	})

	const next = async (event: FormEvent) => {
		event.preventDefault()
		setChecked(true)
		const first = CHECKOUT_FIELDS.find((name) => errors[name])
		if (first) {
			document.getElementById(`campo-${first}`)?.focus()
			return
		}
		if (!saved && save && canSave) {
			setBusy('datos')
			// Si no se pudo guardar, la compra sigue igual con lo escrito.
			try {
				const res = await createAddress({
					recipient_name: data.full_name,
					recipient_phone: normalizePhone(data.phone) ?? data.phone,
					address_line: data.line1,
					reference: data.reference || null,
					district: data.district,
					province: data.province,
					department: data.department,
				})
				const id = res.ok ? res.data?.id : null
				const list = id ? await listUserAddressesServer() : null
				if (id && list?.ok && list.data) {
					setAddresses(list.data as unknown as UserAddress[])
					setAddressId(id)
				}
			} catch (cause) {
				console.warn('[checkout] dirección sin guardar', cause)
			}
			setBusy(null)
		}
		goTo('revisar')
	}

	const remove = async (id: string) => {
		if (!window.confirm('¿Eliminar esta dirección guardada?')) return
		setError(null)
		const res = await deleteAddress(id).catch(() => ({ ok: false as const, message: null }))
		if (!res.ok) return setError(res.message || 'No se pudo eliminar la dirección. Inténtalo de nuevo.')
		const rest = addresses.filter((address) => address.id !== id)
		setAddresses(rest)
		if (addressId === id) setAddressId(rest[0]?.id ?? null)
	}

	const order = async () => {
		if (busy) return
		setBusy('pedido')
		setError(null)
		try {
			const res = await placeOrderWithYape({
				address_mode: saved ? 'existing' : 'new',
				address_id: saved?.id ?? null,
				address_new: saved ? null : { ...data, phone: normalizePhone(data.phone) ?? data.phone },
				contact_email: contact.email.trim(),
				terms_accepted: Boolean(accountEmail) || consent.terms,
				privacy_accepted: Boolean(accountEmail) || consent.privacy,
				user_agent: navigator.userAgent,
				captcha_token: await captchaToken(),
			})
			if (res.ok && res.data) {
				clearStoredCart()
				try {
					window.sessionStorage.removeItem(DRAFT_KEY)
				} catch {
					// No es indispensable.
				}
				// La pantalla de pago tiene su propia dirección: se puede cerrar y volver a abrir.
				router.replace(`/pedido/${res.data.order_id}`)
				return
			}
			setError(res.message || 'No se pudo generar el pedido.')
		} catch {
			setError('Se cortó la conexión. Antes de intentar otra vez, revisa tu correo: si el pedido se generó, ahí está el enlace para pagarlo.')
		}
		setBusy(null)
		window.dispatchEvent(new CustomEvent('sobradin-dice', { detail: '¿Te ayudo con eso?' }))
	}

	if (!cart.lines.length) {
		return (
			<div className={`${card} mx-auto max-w-xl text-center`}>
				<h1 className={heading}>Tu carrito está vacío</h1>
				<p className="mt-3 text-slate-700">Agrega un producto y vuelve para terminar tu compra.</p>
				<Link href="/tienda" className={`${primary} mt-5`}>Ir a la tienda</Link>
			</div>
		)
	}

	return (
		<div ref={topRef} tabIndex={-1} data-compra={step} className="mx-auto w-full max-w-6xl space-y-6 outline-none">
			<h1 className="sr-only">Finalizar compra</h1>
			<PurchaseSteps current={step} />

			<div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:gap-6">
				{step === 'datos' ? (
					<form id="datos" noValidate onSubmit={next} className="space-y-5">
						{addresses.length ? (
							<fieldset className={card}>
								<legend className="sr-only">¿A dónde lo enviamos?</legend>
								<h2 aria-hidden="true" className={heading}>¿A dónde lo enviamos?</h2>
								<div className="mt-4 space-y-3">
									{addresses.map((address) => (
										<div key={address.id} className="flex items-start gap-2 rounded-2xl border border-[#2b1f97]/20 p-4 has-checked:border-[#2b1f97] has-checked:bg-[#f1efff]">
											<label className="flex min-w-0 flex-1 cursor-pointer items-start gap-3">
												<input type="radio" name="address" checked={addressId === address.id} onChange={() => setAddressId(address.id)} className="mt-1 h-5 w-5 shrink-0 accent-[#2b1f97]" />
												<span className="min-w-0 text-slate-700">
													<span className="block font-bold text-[#0e0c33]">{address.full_name}</span>
													<span className="block">{address.line1}</span>
													<span className="block">{[address.district, address.province, address.department].join(', ')}</span>
													<span className="block">{address.phone}</span>
												</span>
											</label>
											<button type="button" onClick={() => void remove(address.id)} aria-label={`Eliminar la dirección ${address.line1}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-slate-600 transition hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-[#2b1f97]">
												<Trash2 aria-hidden="true" className="h-5 w-5" />
											</button>
										</div>
									))}
									<label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-[#2b1f97]/20 p-4 font-bold text-[#0e0c33] has-checked:border-[#2b1f97] has-checked:bg-[#f1efff]">
										<input type="radio" name="address" checked={!saved} onChange={() => setAddressId(null)} className="h-5 w-5 accent-[#2b1f97]" />
										Enviar a otra dirección
									</label>
								</div>
							</fieldset>
						) : null}

						{saved ? null : (
							<section className={card}>
								<h2 className={heading}>Tus datos</h2>
								<div className="mt-5 grid gap-x-4 gap-y-5 sm:grid-cols-6">
									<Field name="email" label="Correo" error={shown.email}>
										<input type="email" autoComplete="email" placeholder="tu.correo@ejemplo.com" {...text('email')} />
									</Field>
									<Field name="phone" label="Celular" error={shown.phone}>
										<input type="tel" autoComplete="tel-national" placeholder="987 654 321" {...text('phone')} />
									</Field>
									<Field name="full_name" label="Nombre completo de quien recibe" error={shown.full_name} wide>
										<input type="text" autoComplete="name" {...text('full_name')} />
									</Field>
									<Field name="department" label="Departamento" error={shown.department}>
										<select {...text('department')} onChange={(event) => update({ department: event.target.value, province: '', district: '' })}>
											<option value="">Elige</option>
											{PERU_DEPARTMENTS.map((name) => <option key={name}>{name}</option>)}
										</select>
									</Field>
									<Field name="province" label="Provincia" error={shown.province}>
										<select {...text('province')} disabled={!data.department} onChange={(event) => update({ province: event.target.value, district: '' })}>
											<option value="">Elige</option>
											{getPeruProvinces(data.department).map((name) => <option key={name}>{name}</option>)}
										</select>
									</Field>
									<Field name="district" label="Distrito" error={shown.district}>
										<select {...text('district')} disabled={!data.province}>
											<option value="">Elige</option>
											{getPeruDistricts(data.department, data.province).map((name) => <option key={name}>{name}</option>)}
										</select>
									</Field>
									<Field name="line1" label="Dirección" error={shown.line1} wide>
										<input type="text" autoComplete="street-address" placeholder="Calle, número, dpto. o lote" {...text('line1')} />
									</Field>
									<Field name="reference" label="Referencia (opcional)" wide>
										<input id="campo-reference" type="text" placeholder="Portón negro, frente a la bodega" value={data.reference} onChange={(event) => update({ reference: event.target.value })} className={input} />
									</Field>
								</div>
								{canSave ? (
									<label className="mt-5 flex cursor-pointer items-center gap-3 text-slate-700">
										<input type="checkbox" checked={save} onChange={(event) => setSave(event.target.checked)} className="h-5 w-5 accent-[#2b1f97]" />
										Guardar esta dirección en mi cuenta
									</label>
								) : null}
							</section>
						)}

						{accountEmail ? null : (
							<section aria-label="Aceptación" className={`${card} space-y-4 text-slate-700`}>
								{(
									[
										['terms', 'los', 'Términos y Condiciones', '/terminos-y-condiciones'],
										['privacy', 'la', 'Política de Privacidad', '/politica-de-privacidad'],
									] as const
								).map(([name, article, title, href]) => (
									<div key={name}>
										<label className="flex cursor-pointer items-start gap-3">
											<input {...props(name)} type="checkbox" checked={consent[name]} onChange={(event) => setConsent({ ...consent, [name]: event.target.checked })} className="mt-0.5 h-5 w-5 shrink-0 accent-[#2b1f97]" />
											<span>
												Acepto {article}{' '}
												<Link href={href} target="_blank" rel="noreferrer" className="font-bold text-[#2b1f97]! underline underline-offset-4">{title}</Link>
											</span>
										</label>
										{shown[name] ? <p id={`error-${name}`} className="mt-1.5 pl-8 text-sm font-medium text-rose-700">{shown[name]}</p> : null}
									</div>
								))}
							</section>
						)}
					</form>
				) : (
					<section data-tour="entrega" className={card}>
						<h2 className={heading}>Revisa la entrega</h2>
						<dl className="mt-4 space-y-3 text-slate-700 [&_dt]:text-sm [&_dd]:font-bold [&_dd]:text-[#0e0c33] [&_dd]:wrap-break-word">
							<div><dt>Recibe</dt><dd>{contact.full_name}</dd></div>
							<div><dt>Dirección</dt><dd>{contact.line1}, {[contact.district, contact.province, contact.department].join(', ')}</dd></div>
							{contact.reference ? <div><dt>Referencia</dt><dd>{contact.reference}</dd></div> : null}
							<div><dt>Celular</dt><dd>{contact.phone}</dd></div>
							<div><dt>Correo, ahí te llega el pedido</dt><dd>{contact.email}</dd></div>
						</dl>
						<button type="button" onClick={() => goTo('datos')} disabled={busy !== null} className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#2b1f97]/30 px-4 font-bold! text-[#2b1f97]! transition hover:bg-[#f1efff] focus-visible:outline-2 focus-visible:outline-[#2b1f97]">
							<ArrowLeft aria-hidden="true" className="h-5 w-5" />
							Corregir datos
						</button>
					</section>
				)}

				<div className="space-y-4 lg:sticky lg:top-28">
					<OrderSummary cart={cart} department={contact.department} />
					{error ? <p role="alert" className="rounded-2xl bg-rose-50 px-4 py-3 font-medium text-rose-800">{error}</p> : null}
					<div data-tour="seguir">
						{step === 'datos' ? (
							<button type="submit" form="datos" disabled={busy !== null} className={primary}>
								{busy ? 'Guardando…' : 'Revisar mi pedido'}
								<ArrowRight aria-hidden="true" className="h-5 w-5" />
							</button>
						) : (
							<button type="button" onClick={() => void order()} disabled={busy !== null} className={primary}>
								{busy ? 'Reservando tus productos…' : 'Generar pedido e ir a pagar'}
								{busy ? null : <ArrowRight aria-hidden="true" className="h-5 w-5" />}
							</button>
						)}
					</div>
					<p aria-live="polite" className={`text-center text-sm leading-snug ${checked && pending ? 'font-medium text-rose-700' : 'text-slate-600'}`}>
						{step === 'revisar'
							? `Reservamos tu pedido por ${PAY_HOURS} horas para que pagues con Yape.`
							: checked && pending
								? `Falta${pending === 1 ? '' : 'n'} ${pending} dato${pending === 1 ? '' : 's'} por completar.`
								: 'Todavía no pagas nada. Primero revisas tu pedido.'}
					</p>
				</div>
			</div>
		</div>
	)
}
