'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useState, useTransition } from 'react'

import { formatPEN } from '@/utils/format'
import { SHIPPING_LIMA, SHIPPING_PROVINCE } from '@/utils/shipping'
import { clearStoredCart } from '@/app/locale/store/cartStorage'
import PurchaseSteps from '@/app/components/purchaseSteps/purchaseSteps'
import { createClient as createBrowserClient } from '@/utils/supabase/client'
import {
	MAX_ADDRESSES_PER_USER,
	getRecaptchaSiteKey,
} from '@/utils/supabase/config'
import { PERU_DEPARTMENTS, getPeruDistricts, getPeruProvinces } from '@/utils/ubigeo/peru'
import {
	createAddress,
	deleteAddress,
	getCurrentCart,
	listUserAddressesServer,
	placeOrderWithYape,
	type ActionState,
	type CartPayload,
	type PlaceOrderInput,
} from '@/app/actions'

type Step = 'address' | 'confirm' | 'yape'

interface Props {
	initialCart: CartPayload
	initialAddresses: Array<Record<string, unknown>>
	initialYapeAccount: { phone: string; holder_name: string; qr_image_url: string } | null
	initialWhatsapp: string | null
	accountEmail: string | null
}

interface UserAddress {
	id: string
	full_name: string
	phone: string
	department: string
	province: string
	district: string
	line1: string
	line2: string | null
	zip_code: string | null
	reference: string | null
	is_default: boolean
}

const RECAPTCHA_SITE_KEY = (() => {
	try {
		return getRecaptchaSiteKey()
	} catch {
		return null
	}
})()

declare global {
	interface Window {
		grecaptcha?: {
			ready: (cb: () => void) => void
			execute: (siteKey: string, options: { action: string }) => Promise<string>
			render?: (container: HTMLElement | string, options: Record<string, unknown>) => number
			getResponse?: (widgetId?: number) => string
			reset?: (widgetId?: number) => void
		}
	}
}

const CheckoutCartSummary: React.FC<{ cart: CartPayload }> = ({ cart }) => {
	const totals = cart.totals
	const isFreeShipping = Boolean(totals.free_shipping || (totals.coupon_free_shipping && !totals.coupon_error))
	// Agrupar líneas por combo para mostrarlas como una sola unidad.
	const groups = (() => {
		const result: Array<{ id: string; type: 'combo' | 'product'; comboName?: string; lines: typeof cart.lines }> = []
		const byCombo = new Map<string, typeof cart.lines>()
		for (const line of cart.lines) {
			if (line.combo_id) {
				const key = line.combo_instance_id ?? line.combo_id
				const arr = byCombo.get(key) ?? []
				arr.push(line)
				byCombo.set(key, arr)
			} else {
				result.push({ id: line.id, type: 'product', lines: [line] })
			}
		}
		for (const [comboId, lines] of byCombo) {
			result.push({ id: comboId, type: 'combo', comboName: lines[0]?.combo_name ?? 'Combo', lines })
		}
		return result
	})()
	return (
		<section className="rounded-[1.6rem] border border-white/70 bg-white/85 p-5 shadow-[0_18px_40px_rgba(31,42,155,0.1)] sm:p-7">
			<p className="text-xs font-black uppercase tracking-[0.3em] text-[#1f2a9b]">Tu pedido</p>
			<ul className="mt-4 divide-y divide-indigo-50/80">
				{groups.map((group) => {
					if (group.type === 'product') {
						const l = group.lines[0]
						return (
							<li key={group.id} className="flex items-center justify-between gap-3 py-3">
								<div className="min-w-0">
									<p className="truncate text-sm font-black text-[#101010]">{l.product?.name ?? l.variant?.sku}</p>
									<p className="mt-0.5 text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
										{l.variant?.sku} · x {l.quantity}
									</p>
								</div>
								<p className="text-sm font-black text-[#1f2a9b]">{formatPEN(l.unit_price * l.quantity)}</p>
							</li>
						)
					}
					const lines = group.lines
					const comboTotal = lines.reduce((s, l) => s + (l.unit_price ?? 0) * (l.quantity ?? 0), 0)
					return (
						<li key={group.id} className="py-3">
							<div className="flex items-center justify-between gap-3">
								<div className="min-w-0">
									<p className="truncate text-sm font-black text-[#1f2a9b]">
										{group.comboName}
										<span className="ml-1 text-[0.62rem] font-bold uppercase tracking-[0.16em] text-slate-400">
											combo
										</span>
									</p>
									<ul className="mt-1 space-y-0.5">
										{lines.map((l) => (
											<li key={l.id} className="flex items-center gap-1.5 text-[0.72rem] text-slate-600">
												<span className="font-black text-slate-500">x{l.quantity}</span>
												<span className="truncate">{l.product?.name ?? l.variant?.sku}</span>
											</li>
										))}
									</ul>
								</div>
								<p className="shrink-0 text-sm font-black text-[#1f2a9b]">{formatPEN(comboTotal)}</p>
							</div>
						</li>
					)
				})}
				{cart.lines.length === 0 ? (
					<li className="py-5 text-center text-sm font-bold uppercase tracking-[0.22em] text-slate-500">
						Sin productos en el carrito
					</li>
				) : null}
			</ul>
			<div className="mt-4 space-y-2 text-sm sm:text-base">
				<div className="flex items-center justify-between gap-4">
					<span className="font-bold text-slate-600">Subtotal</span>
					<span className="font-bold text-slate-900">{formatPEN(totals.subtotal + totals.igv_total)}</span>
				</div>
				<div className="flex items-center justify-between gap-4">
					<span className="font-bold text-slate-600">Descuento</span>
					<span className="font-bold text-slate-900">
						{formatPEN(Math.max(0, totals.discount_total - (totals.coupon_discount ?? 0)))}
					</span>
				</div>
				{totals.applied_coupon_id && !totals.coupon_error ? (
					<div className="flex items-center justify-between gap-4">
						<span className="font-bold text-slate-600">Cupón {totals.applied_coupon_code ?? ''}</span>
						<span className="font-bold text-rose-600">
							{totals.coupon_free_shipping ? 'Envío gratis' : `− ${formatPEN(totals.coupon_discount ?? 0)}`}
						</span>
					</div>
				) : null}
				{totals.coupon_error ? (
					<p className="text-xs font-semibold text-rose-600">
						Cupón {totals.applied_coupon_code ?? ''}: {totals.coupon_error} Quítalo desde el carrito.
					</p>
				) : null}
				<div className="flex items-center justify-between gap-4">
					<span className="font-bold text-slate-600">Envío</span>
					<span className={`text-right font-bold ${isFreeShipping ? 'text-emerald-700' : 'text-slate-900'}`}>
						{isFreeShipping ? 'Gratis' : totals.shipping_total > 0 ? formatPEN(totals.shipping_total) : `Desde S/ ${SHIPPING_LIMA}, se paga aparte`}
					</span>
				</div>
				<div className="my-3 h-px w-full bg-gradient-to-r from-transparent via-indigo-200 to-transparent" />
				<div className="flex items-end justify-between gap-4">
					<span className="text-sm font-black uppercase tracking-[0.28em] text-[#1f2a9b] sm:text-base">Total</span>
					<span className="text-3xl font-black text-[#1f2a9b] sm:text-4xl">{formatPEN(totals.total)}</span>
				</div>
			</div>
		</section>
	)
}

const StepIndicator: React.FC<{ step: Step }> = ({ step }) => {
	const order: Array<Step> = ['address', 'confirm', 'yape']
	const labels: Record<Step, string> = {
		address: 'Dirección',
		confirm: 'Confirmar',
		yape: 'Pago Yape',
	}
	const activeIdx = order.indexOf(step)
	return (
		<ol className="mx-auto flex max-w-[640px] items-center justify-between gap-2 rounded-[1.5rem] border border-white/70 bg-white/70 px-4 py-4 shadow-[0_14px_30px_rgba(31,42,155,0.08)] sm:px-6">
			{order.map((s, idx) => {
				const state = idx < activeIdx ? 'done' : idx === activeIdx ? 'active' : 'pending'
				return (
					<li key={s} className="flex min-w-0 flex-1 items-center gap-2">
						<span
							className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-black shadow-[0_10px_20px_rgba(31,42,155,0.08)] ${
								state === 'done'
									? 'bg-emerald-500 text-white'
									: state === 'active'
										? 'bg-[#1f2a9b] text-white'
										: 'bg-indigo-50 text-slate-500'
							}`}
						>
							{state === 'done' ? '✓' : idx + 1}
						</span>
						<span
							className={`truncate text-[10px] font-black uppercase tracking-[0.18em] sm:text-xs ${
								state === 'pending' ? 'text-slate-500' : 'text-[#1f2a9b]'
							}`}
						>
							{labels[s]}
						</span>
						{idx < order.length - 1 ? (
							<span className="ml-1 hidden h-px flex-1 bg-gradient-to-r from-indigo-200 via-indigo-300 to-transparent sm:block" />
						) : null}
					</li>
				)
			})}
		</ol>
	)
}

const LabeledField: React.FC<{
	label: string
	required?: boolean
	children: React.ReactNode
	labelClassName?: string
}> = ({ label, required, children, labelClassName }) => (
	<label className="block space-y-1.5">
		<span className={`block text-xs font-black uppercase tracking-[0.22em] text-slate-600 ${labelClassName ?? ''}`}>
			{label} {required ? <span className="text-rose-500">*</span> : null}
		</span>
		{children}
	</label>
)

const fieldClass =
	'w-full rounded-[1rem] border border-indigo-100 bg-white/95 px-4 py-3 text-sm font-semibold text-slate-900 outline-none ring-0 transition focus:border-[#1f2a9b] focus:shadow-[0_0_0_4px_rgba(31,42,155,0.12)]'

const selectClass = `${fieldClass} disabled:cursor-not-allowed disabled:bg-indigo-50/60 disabled:text-slate-400`

function useRecaptchaReady(): { ready: boolean; execute: (action: string) => Promise<string | null> } {
	const [ready, setReady] = useState<boolean>(typeof window !== 'undefined' && !!window.grecaptcha)
	useEffect(() => {
		if (!RECAPTCHA_SITE_KEY) {
			setReady(true)
			return
		}
		if (typeof window === 'undefined') return
		if (window.grecaptcha) {
			setReady(true)
			return
		}
		const existing = document.querySelector<HTMLScriptElement>('script[data-sv-recaptcha="1"]')
		if (existing) return
		const s = document.createElement('script')
		s.async = true
		s.defer = true
		s.src = `https://www.google.com/recaptcha/api.js?render=${RECAPTCHA_SITE_KEY}`
		s.dataset.svRecaptcha = '1'
		s.onload = () => setReady(true)
		document.head.appendChild(s)
	}, [])
	const execute = async (action: string): Promise<string | null> => {
		if (!RECAPTCHA_SITE_KEY) return null
		if (!window.grecaptcha) return null
		await new Promise<void>((res) => {
			if (!window.grecaptcha) return res()
			window.grecaptcha.ready(() => res())
		})
		if (!window.grecaptcha) return null
		try {
			const tok = await window.grecaptcha.execute(RECAPTCHA_SITE_KEY, { action })
			return tok || null
		} catch {
			return null
		}
	}
	return { ready, execute }
}

export default function CheckoutFlow({ initialCart, initialAddresses, initialYapeAccount, initialWhatsapp, accountEmail }: Props) {
	const [step, setStep] = useState<Step>('address')
	const [cart, setCart] = useState<CartPayload>(initialCart)
	const [addresses, setAddresses] = useState<UserAddress[]>(
		(initialAddresses as unknown as UserAddress[]) ?? []
	)

	const [addressMode, setAddressMode] = useState<'existing' | 'new' | 'guest'>('new')
	const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
	const [newAddress, setNewAddress] = useState({
		full_name: '',
		phone: '',
		email: '',
		department: '',
		province: '',
		district: '',
		line1: '',
		reference: '',
	})
	const provinceOptions = useMemo(() => getPeruProvinces(newAddress.department), [newAddress.department])
	const districtOptions = useMemo(
		() => getPeruDistricts(newAddress.department, newAddress.province),
		[newAddress.department, newAddress.province]
	)
	const [termsAccepted, setTermsAccepted] = useState(false)
	const [privacyAccepted, setPrivacyAccepted] = useState(false)
	const isAuthenticated = Boolean(accountEmail)

	const [placeState, setPlaceState] = useState<
		| ActionState<{
				order_id: string
				order_number: string
				total: number
				currency: string
				payment_id: string
				contact_email: string
				contact_recipient_name: string | null
				free_shipping: boolean
		  }>
		| null
	>(null)
	const [placePending, setPlacePending] = useState(false)
	const [placeGlobalError, setPlaceGlobalError] = useState<string | null>(null)

	const { execute: executeCaptcha } = useRecaptchaReady()

	async function placeOrderAndWait(payload: PlaceOrderInput): Promise<
		ActionState<{
			order_id: string
			order_number: string
			total: number
			currency: string
			payment_id: string
			contact_email: string
			contact_recipient_name: string | null
			free_shipping: boolean
		}>
	> {
		setPlacePending(true)
		setPlaceGlobalError(null)
		try {
			const res = (await placeOrderWithYape(payload)) as ActionState<{
				order_id: string
				order_number: string
				total: number
				currency: string
				payment_id: string
				contact_email: string
				contact_recipient_name: string | null
				free_shipping: boolean
			}>
			setPlaceState(res)
			if (!res.ok) setPlaceGlobalError(res.message || 'No se pudo generar el pedido.')
			return res
		} finally {
			setPlacePending(false)
		}
	}

	const placed = useMemo(
		() => (placeState && placeState.ok ? (placeState.data as NonNullable<typeof placeState.data>) : null),
		[placeState]
	)
	const placeError = useMemo(() => (placeState && !placeState.ok ? placeState.message : null), [placeState])
	const deliveryDepartment = useMemo(() => {
		if (addressMode === 'existing' && selectedAddressId) {
			return addresses.find((address) => address.id === selectedAddressId)?.department ?? ''
		}
		return newAddress.department
	}, [addressMode, addresses, newAddress.department, selectedAddressId])
	const isLimaDepartment = deliveryDepartment.trim().toLocaleLowerCase('es-PE') === 'lima'
	const shalomShippingPrice = isLimaDepartment ? SHIPPING_LIMA : SHIPPING_PROVINCE

	const [successRefreshed, setSuccessRefreshed] = useState(false)

	const [postSignupState, setPostSignupState] = useState<{
		status: 'idle' | 'loading' | 'ok' | 'error'
		message?: string | null
	}>({ status: 'idle' })
	const [signupPassword, setSignupPassword] = useState('')
	const [signupName, setSignupName] = useState('')
	const [signupOptInShown, setSignupOptInShown] = useState(true)

	const [addressServerBusy, setAddressServerBusy] = useState(false)
	const [addressBanner, setAddressBanner] = useState<{ tone: 'error' | 'ok'; text: string } | null>(null)
	const [saveAddressOnConfirm, setSaveAddressOnConfirm] = useState(true)

	const [, startTransition] = useTransition()

	useEffect(() => {
		if (addresses.length && !selectedAddressId) {
			const def = addresses.find((a) => a.is_default) ?? addresses[0]
			if (def) {
				setSelectedAddressId(def.id)
				setAddressMode('existing')
				if (!newAddress.email) {
					setNewAddress((s) => ({ ...s, email: '' }))
				}
			}
		} else if (!addresses.length) {
			setAddressMode('new')
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [addresses.length])

	useEffect(() => {
		if (cart.lines.length === 0 && successRefreshed === false) {
			startTransition(async () => {
				const latest = await getCurrentCart()
				setCart(latest)
				const addr = await listUserAddressesServer()
				if (addr.ok && Array.isArray(addr.data)) {
					setAddresses(addr.data as unknown as UserAddress[])
				}
			})
			setSuccessRefreshed(true)
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	const effectiveEmail = useMemo(() => {
		if (addressMode === 'existing' && selectedAddressId) {
			const a = addresses.find((x) => x.id === selectedAddressId)
			if (a?.['email' as keyof UserAddress]) return String(a['email' as keyof UserAddress])
			// Las direcciones guardadas no almacenan correo: usamos el de la cuenta.
			return accountEmail ?? ''
		}
		return newAddress.email
	}, [addressMode, selectedAddressId, addresses, newAddress.email, accountEmail])

	const canGoConfirm = useMemo(() => {
		if (cart.lines.length === 0) return false
		if (!isAuthenticated && (!termsAccepted || !privacyAccepted)) return false
		const email = effectiveEmail.trim()
		if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false
		if (addressMode === 'existing') return Boolean(selectedAddressId)
		return Boolean(
			newAddress.full_name.trim() &&
				newAddress.phone.trim() &&
				newAddress.department.trim() &&
				newAddress.province.trim() &&
				newAddress.district.trim() &&
				newAddress.line1.trim()
		)
	}, [cart.lines.length, termsAccepted, privacyAccepted, isAuthenticated, effectiveEmail, addressMode, selectedAddressId, newAddress])

	const userHasAddresses = addresses.length > 0
	const hitAddressLimit = addresses.length >= MAX_ADDRESSES_PER_USER

	async function handleDeleteAddress(addressId: string) {
		if (!confirm('¿Eliminar esta dirección guardada?')) return
		setAddressServerBusy(true)
		setAddressBanner(null)
		try {
			const res = await deleteAddress(addressId)
			if (!res.ok) {
				setAddressBanner({ tone: 'error', text: res.message || 'No se pudo eliminar la dirección.' })
				return
			}
			const next = addresses.filter((a) => a.id !== addressId)
			setAddresses(next)
			if (selectedAddressId === addressId) {
				setSelectedAddressId(next[0]?.id ?? null)
				if (!next.length) setAddressMode('new')
			}
			setAddressBanner({ tone: 'ok', text: 'Dirección eliminada.' })
		} finally {
			setAddressServerBusy(false)
		}
	}

	// La IP la obtiene el servidor; aquí solo se envía el navegador usado.
	const readUserAgent = (): string | null =>
		typeof navigator !== 'undefined' ? navigator.userAgent ?? null : null

	const buildPlacePayload = async (): Promise<PlaceOrderInput> => {
		const ua = readUserAgent()
		const contact_email = effectiveEmail.trim()
		const base: PlaceOrderInput = {
			address_mode: addressMode,
			address_id: addressMode === 'existing' ? selectedAddressId : null,
			contact_email,
			terms_accepted: isAuthenticated || termsAccepted,
			privacy_accepted: isAuthenticated || privacyAccepted,
			user_agent: ua,
			captcha_token: null,
		}
		if (addressMode === 'new' || addressMode === 'guest') {
			base.address_new = {
				full_name: newAddress.full_name.trim(),
				phone: newAddress.phone.trim(),
				department: newAddress.department.trim(),
				province: newAddress.province.trim(),
				district: newAddress.district.trim(),
				line1: newAddress.line1.trim(),
				reference: newAddress.reference.trim() || null,
			}
		}
		return base
	}

	const handleCreateAccount = async () => {
		if (!placed) return
		const email = placed.contact_email?.trim()
		if (!email) return
		const password = signupPassword
		if (password.length < 6) {
			setPostSignupState({ status: 'error', message: 'La contraseña debe tener al menos 6 caracteres.' })
			return
		}
		const fullName =
			(signupName.trim() || placed.contact_recipient_name || '').trim() || 'Cliente Sobrao'
		setPostSignupState({ status: 'loading' })
		try {
			const sb = createBrowserClient()
			const { data, error } = await sb.auth.signUp({
				email,
				password,
				options: {
					data: { full_name: fullName },
					emailRedirectTo: typeof window !== 'undefined' ? `${window.location.origin}/` : undefined,
				},
			})
			if (error) {
				if (/already registered|already exists|already been taken|duplicate/i.test(error.message || '')) {
					setPostSignupState({
						status: 'error',
						message:
							'Ya existe una cuenta con este correo. Puedes iniciar sesión desde el botón superior — tu pedido ya quedó registrado con nosotros sin cuenta de todos modos.',
					})
					return
				}
				setPostSignupState({ status: 'error', message: error.message || 'No se pudo crear la cuenta.' })
				return
			}
			if (data.user && (data.user.identities?.length ?? 0) === 0) {
				setPostSignupState({
					status: 'error',
					message:
						'Ya existe una cuenta con este correo. Puedes iniciar sesión desde el botón superior — tu pedido ya quedó registrado con nosotros sin cuenta de todos modos.',
				})
				return
			}
			setPostSignupState({
				status: 'ok',
				message:
					'Cuenta creada. Te enviamos un correo para confirmar tu dirección. Luego podrás iniciar sesión para ver el estado de tu pedido y guardar direcciones.',
			})
		} catch (e) {
			setPostSignupState({ status: 'error', message: e instanceof Error ? e.message : 'Error inesperado.' })
		}
	}

	return (
		<div className="mx-auto w-full max-w-[1440px] px-3 sm:px-5 md:px-6 lg:px-8 xl:px-10">
			<div className="mx-auto mb-6 w-full max-w-[1280px]">
				<PurchaseSteps current={step === 'yape' ? 'completada' : 'recojo'} />
			</div>

			<div className="mx-auto grid max-w-[720px] lg:hidden lg:max-w-none">
				<StepIndicator step={step} />
			</div>

			{cart.lines.length === 0 && step !== 'yape' ? (
				<div className="rounded-[1.8rem] border border-white/70 bg-white/75 p-6 text-center shadow-[0_18px_40px_rgba(31,42,155,0.08)]">
					<p className="text-xs font-black uppercase tracking-[0.24em] text-[#1f2a9b]">Sin productos para procesar</p>
					<p className="mt-3 text-sm font-semibold leading-7 text-slate-700 sm:text-base">
						Agrega productos desde la tienda para continuar con el checkout.
					</p>
					<Link
						href="/tienda"
						className="mt-4 inline-flex items-center justify-center rounded-[1.3rem] bg-[#1f2a9b] px-7 py-3 text-sm font-black uppercase tracking-[0.24em] text-white shadow-[0_14px_30px_rgba(31,42,155,0.28)] hover:bg-[#2B1F97]"
					>
						Ir a la tienda
					</Link>
				</div>
			) : null}

			{step === 'address' && cart.lines.length > 0 ? (
				<div className="mx-auto mt-6 grid w-full max-w-[1280px] grid-cols-1 gap-6 lg:grid-cols-12">
					<div className="lg:col-span-7">
					<section className="rounded-[1.6rem] border border-white/70 bg-white/85 p-5 shadow-[0_18px_40px_rgba(31,42,155,0.1)] sm:p-7">
						<p className="text-xs font-black uppercase tracking-[0.3em] text-[#1f2a9b]">Paso 1 · Datos de contacto y entrega</p>

						<div className="mt-4 flex flex-wrap items-center gap-2">
							{userHasAddresses ? (
								<>
									<button
										type="button"
										onClick={() => setAddressMode('existing')}
										className={`rounded-full px-3 py-1 text-[0.6rem] font-black uppercase tracking-[0.16em] transition ${
											addressMode === 'existing'
												? 'bg-[#1f2a9b] text-white shadow-[0_14px_30px_rgba(31,42,155,0.25)]'
												: 'bg-indigo-50 text-slate-700 hover:bg-indigo-100'
										}`}
									>
										Mis direcciones ({addresses.length}/{MAX_ADDRESSES_PER_USER})
									</button>
									<button
										type="button"
										disabled={hitAddressLimit}
										onClick={() => setAddressMode('new')}
										aria-label="Agregar otra dirección"
										title={
											hitAddressLimit
												? `Solo puedes tener ${MAX_ADDRESSES_PER_USER} direcciones guardadas. Elimina una antes.`
												: 'Agregar otra dirección'
										}
										className={`grid h-7 w-7 place-items-center rounded-full text-base font-black leading-none transition ${
											addressMode === 'new'
												? 'bg-[#1f2a9b] text-white shadow-[0_14px_30px_rgba(31,42,155,0.25)]'
												: hitAddressLimit
												? 'cursor-not-allowed bg-slate-100 text-slate-400'
												: 'bg-indigo-50 text-slate-700 hover:bg-indigo-100'
										}`}
									>
										+
									</button>
								</>
							) : (
								<span className="text-[0.6rem] font-black uppercase tracking-[0.22em] text-slate-500">
									Nueva dirección
								</span>
							)}
							{hitAddressLimit ? (
								<p className="w-full text-[0.74rem] font-black uppercase tracking-[0.2em] text-amber-700">
									· Llegaste al límite de {MAX_ADDRESSES_PER_USER} direcciones guardadas. Elimina una en "Mis direcciones" para agregar otra, o continúa sin guardar.
								</p>
							) : null}
						</div>

						<div className="mt-5 space-y-5">
							{addressMode === 'existing' ? (
								<div className="space-y-3">
									{addresses.map((a) => (
										<label
											key={a.id}
											className={`flex cursor-pointer items-start gap-3 rounded-[1.3rem] border px-4 py-4 transition ${
												selectedAddressId === a.id
													? 'border-[#1f2a9b] bg-indigo-50/70 shadow-[0_14px_30px_rgba(31,42,155,0.1)]'
													: 'border-indigo-100 bg-white hover:border-indigo-200'
											}`}
										>
											<input
												type="radio"
												name="address"
												className="mt-1 h-4 w-4 accent-[#1f2a9b]"
												checked={selectedAddressId === a.id}
												onChange={() => setSelectedAddressId(a.id)}
											/>
											<div className="min-w-0 flex-1">
												<p className="text-sm font-black text-[#101010]">
													{a.full_name}{' '}
													{a.is_default ? (
														<span className="ml-2 rounded-full bg-[#1f2a9b]/10 px-2 py-0.5 text-[10px] font-black uppercase tracking-[0.2em] text-[#1f2a9b]">
															Predeterminada
														</span>
													) : null}
												</p>
												<p className="mt-0.5 text-xs font-bold text-slate-600">
													Teléfono: {a.phone}
												</p>
												<p className="mt-1 text-sm font-semibold leading-7 text-slate-800">
													{a.line1}
													{a.line2 ? ` · ${a.line2}` : null}
												</p>
												<p className="text-sm font-semibold leading-7 text-slate-700">
													{a.district} / {a.province} / {a.department}
													{a.zip_code ? ` · ${a.zip_code}` : null}
												</p>
												{a.reference ? (
													<p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
														Referencia: {a.reference}
													</p>
												) : null}
											</div>
											<button
												type="button"
												disabled={addressServerBusy}
												onClick={(e) => {
													e.preventDefault()
													e.stopPropagation()
													void handleDeleteAddress(a.id)
												}}
												className="shrink-0 rounded-full border border-rose-100 bg-rose-50 px-3 py-2 text-[0.7rem] font-black uppercase tracking-[0.2em] text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
											>
												Eliminar
											</button>
										</label>
									))}
								</div>
							) : null}

							{addressMode === 'new' || addressMode === 'guest' ? (
								<div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
									<LabeledField label="Tu correo para el estado del pedido" required labelClassName="min-h-[2rem]">
										<input
											type="email"
											value={newAddress.email}
											onChange={(e) => setNewAddress({ ...newAddress, email: e.target.value })}
											className={fieldClass}
											placeholder="tu.correo@ejemplo.com"
											autoComplete="email"
										/>
									</LabeledField>
									<LabeledField label="Teléfono móvil" required labelClassName="min-h-[2rem]">
										<input
											type="tel"
											value={newAddress.phone}
											onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
											className={fieldClass}
											placeholder="9XXXXXXXX"
											autoComplete="tel"
										/>
									</LabeledField>
									<div className="sm:col-span-2">
										<LabeledField label="Nombre completo de quien recibe" required>
											<input
												type="text"
												value={newAddress.full_name}
												onChange={(e) => setNewAddress({ ...newAddress, full_name: e.target.value })}
												className={fieldClass}
												placeholder="Ej. Luis Mendoza"
												autoComplete="name"
											/>
										</LabeledField>
									</div>
									<div className="grid grid-cols-1 gap-4 sm:col-span-2 sm:grid-cols-3">
										<LabeledField label="Departamento" required>
											<select
												value={newAddress.department}
												onChange={(e) =>
													setNewAddress({ ...newAddress, department: e.target.value, province: '', district: '' })
												}
												className={selectClass}
											>
												<option value="">Elige departamento</option>
												{PERU_DEPARTMENTS.map((department) => (
													<option key={department} value={department}>
														{department}
													</option>
												))}
											</select>
										</LabeledField>
										<LabeledField label="Provincia" required>
											<select
												value={newAddress.province}
												disabled={!newAddress.department}
												onChange={(e) =>
													setNewAddress({ ...newAddress, province: e.target.value, district: '' })
												}
												className={selectClass}
											>
												<option value="">Elige provincia</option>
												{provinceOptions.map((province) => (
													<option key={province} value={province}>
														{province}
													</option>
												))}
											</select>
										</LabeledField>
										<LabeledField label="Distrito" required>
											<select
												value={newAddress.district}
												disabled={!newAddress.province}
												onChange={(e) => setNewAddress({ ...newAddress, district: e.target.value })}
												className={selectClass}
											>
												<option value="">Elige distrito</option>
												{districtOptions.map((district) => (
													<option key={district} value={district}>
														{district}
													</option>
												))}
											</select>
										</LabeledField>
									</div>
									<div className="sm:col-span-2">
										<LabeledField label="Dirección (calle / número / lote / etc)" required>
											<input
												type="text"
												value={newAddress.line1}
												onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })}
												className={fieldClass}
												placeholder="Calle Principal 123 · Dpto 402"
												autoComplete="street-address"
											/>
										</LabeledField>
									</div>
									<div className="sm:col-span-2">
										<LabeledField label="Notas o referencias para el delivery">
											<textarea
												value={newAddress.reference}
												onChange={(e) => setNewAddress({ ...newAddress, reference: e.target.value })}
												className={`${fieldClass} min-h-[80px] resize-y`}
												placeholder="Frente a bodega El Sol / portón negro / timbre 2° piso"
											/>
										</LabeledField>
									</div>
									{addressMode === 'new' ? (
										<div className="sm:col-span-2">
											<label className="flex cursor-pointer items-start gap-3 rounded-[1rem] border border-indigo-100 bg-indigo-50/40 px-4 py-3 hover:bg-indigo-50/80">
												<input
													type="checkbox"
													className="mt-0.5 h-5 w-5 shrink-0 accent-[#1f2a9b]"
													checked={saveAddressOnConfirm && !hitAddressLimit}
													disabled={hitAddressLimit}
													onChange={(e) => setSaveAddressOnConfirm(e.target.checked)}
												/>
												<p className="min-w-0 text-xs font-black uppercase leading-6 tracking-[0.2em] text-[#1f2a9b] sm:text-sm">
													Guardar dirección en mi cuenta
												</p>
											</label>
										</div>
									) : null}
								</div>
							) : null}
						</div>
					</section>

					{!isAuthenticated ? <section className="mt-3 space-y-1 rounded-[1.6rem] border border-white/70 bg-white/85 px-4 py-4 shadow-[0_18px_40px_rgba(31,42,155,0.1)] sm:px-5 sm:py-5">
						<label className="flex cursor-pointer items-center gap-3 rounded-[1rem] px-2 py-2 hover:bg-indigo-50/60">
							<input
								type="checkbox"
								className="h-5 w-5 shrink-0 accent-[#1f2a9b]"
								checked={termsAccepted}
								onChange={(e) => setTermsAccepted(e.target.checked)}
							/>
							<span className="text-sm font-semibold leading-6 text-slate-800">
								Acepto los{' '}
								<Link
									href="/terminos-y-condiciones"
									target="_blank"
									rel="noreferrer"
									className="font-black text-[#1f2a9b] underline underline-offset-4"
								>
									Términos y Condiciones
								</Link>{' '}
								(políticas de envío, cambios, devoluciones y pago rechazado).
							</span>
						</label>
						<label className="flex cursor-pointer items-center gap-3 rounded-[1rem] px-2 py-2 hover:bg-indigo-50/60">
							<input
								type="checkbox"
								className="h-5 w-5 shrink-0 accent-[#1f2a9b]"
								checked={privacyAccepted}
								onChange={(e) => setPrivacyAccepted(e.target.checked)}
							/>
							<span className="text-sm font-semibold leading-6 text-slate-800">
								Acepto la{' '}
								<Link
									href="/politica-de-privacidad"
									target="_blank"
									rel="noreferrer"
									className="font-black text-[#1f2a9b] underline underline-offset-4"
								>
									Política de Privacidad
								</Link>{' '}
								(qué datos guardamos, para qué y tus derechos según Ley 29733).
							</span>
						</label>
						{(!termsAccepted || !privacyAccepted) && (
							<p className="text-xs font-bold uppercase tracking-[0.18em] text-amber-700">
								Ambos consentimientos son obligatorios para finalizar la compra.
							</p>
						)}
					</section> : null}

					{addressBanner ? (
						<div
							className={`mt-3 rounded-[1.2rem] border px-4 py-3 text-xs font-black uppercase tracking-[0.2em] ${
								addressBanner.tone === 'error'
									? 'border-rose-200 bg-rose-50 text-rose-800'
									: 'border-emerald-200 bg-emerald-50 text-emerald-800'
							}`}
						>
							{addressBanner.text}
						</div>
					) : null}
					</div>

					<aside className="lg:sticky lg:top-32 lg:col-span-5 lg:h-fit space-y-6">
						<CheckoutCartSummary cart={cart} />
						<button
							type="button"
							disabled={!canGoConfirm || placePending || addressServerBusy}
							onClick={async () => {
								if (
									addressMode === 'new' &&
									saveAddressOnConfirm &&
									!hitAddressLimit
								) {
									setAddressServerBusy(true)
									setAddressBanner(null)
									try {
										const res = await createAddress({
											recipient_name: newAddress.full_name.trim(),
											recipient_phone: newAddress.phone.trim(),
											address_line: newAddress.line1.trim(),
											reference: newAddress.reference.trim() || null,
											district: newAddress.district.trim(),
											province: newAddress.province.trim(),
											department: newAddress.department.trim(),
											label: null,
										})
										if (!res.ok) {
											if (
												/reservado|límite|límite|máximo|elimina/i.test(
													res.message || ''
												)
											) {
												setAddressBanner({
													tone: 'error',
													text:
														res.message ||
														'Alcanzaste el límite de direcciones. Puedes continuar sin guardar, o eliminar una dirección existente.',
												})
											} else {
												setAddressBanner({
													tone: 'error',
													text:
														res.message ||
														'No se pudo guardar la dirección. Continuarás sin guardarla en tu cuenta.',
												})
											}
											setStep('confirm')
											return
										}
										if (res.data && typeof res.data === 'object' && 'id' in res.data) {
											const saved = res.data as { id: string }
											const addr = await listUserAddressesServer()
											if (addr.ok && Array.isArray(addr.data)) {
												const list = addr.data as unknown as UserAddress[]
												setAddresses(list)
												const created =
													list.find((x) => x.id === saved.id) ?? list[0] ?? null
												if (created) {
													setSelectedAddressId(created.id)
													setAddressMode('existing')
												}
											}
											setAddressBanner({
												tone: 'ok',
												text: 'Dirección guardada en tu cuenta.',
											})
										}
									} catch (e) {
										void e
										setAddressBanner({
											tone: 'error',
											text: 'No se pudo guardar la dirección. Continuarás sin guardarla.',
										})
									} finally {
										setAddressServerBusy(false)
									}
								}
								setStep('confirm')
							}}
							className={`w-full rounded-[1.5rem] px-7 py-4 text-sm font-black uppercase tracking-[0.26em] text-white shadow-[0_20px_42px_rgba(31,42,155,0.28)] transition sm:text-base ${
								canGoConfirm && !addressServerBusy
									? 'bg-[#1f2a9b] hover:bg-[#2B1F97]'
									: 'pointer-events-none bg-slate-300 shadow-none'
							}`}
						>
							{addressServerBusy
								? 'Guardando dirección en tu cuenta…'
								: 'Continuar a revisar pedido →'}
						</button>
					</aside>
				</div>
			) : null}

			{step === 'confirm' && cart.lines.length > 0 ? (
				<form
					action={async (form: FormData) => {
						void form
						const payload = await buildPlacePayload()
						const captchaTok = RECAPTCHA_SITE_KEY ? await executeCaptcha('place_order') : null
						const res = await placeOrderAndWait({ ...payload, captcha_token: captchaTok })
						if (res && res.ok && res.data) {
							clearStoredCart()
							setCart({ ...cart, lines: [], totals: { ...cart.totals, subtotal: 0, discount_total: 0, igv_total: 0, shipping_total: 0, total: 0 } })
							setStep('yape')
						}
					}}
					className="mx-auto mt-6 grid w-full max-w-[1280px] grid-cols-1 gap-6 lg:grid-cols-12"
				>
					<aside className="lg:sticky lg:top-32 lg:col-span-5 lg:h-fit space-y-6 lg:order-2">
						<CheckoutCartSummary cart={cart} />
					</aside>

					<div className="space-y-6 lg:col-span-7 lg:order-1">
					<section className="rounded-[1.6rem] border border-white/70 bg-white/85 p-5 shadow-[0_18px_40px_rgba(31,42,155,0.1)] sm:p-7">
						<p className="text-xs font-black uppercase tracking-[0.3em] text-[#1f2a9b]">Dirección de entrega</p>
						{addressMode === 'existing' && selectedAddressId ? (
							(() => {
								const a = addresses.find((x) => x.id === selectedAddressId)
								if (!a) return null
								return (
									<div className="mt-4 space-y-1 text-sm font-semibold leading-7 text-slate-800">
										<p className="font-black text-[#101010]">{a.full_name}</p>
										<p>📧 {effectiveEmail || 'Sin correo'}</p>
										<p>📞 {a.phone}</p>
										<p>
											{a.line1}
											{a.line2 ? ` · ${a.line2}` : null}
										</p>
										<p>
											{a.district} / {a.province} / {a.department}
										</p>
										{a.reference ? <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Ref: {a.reference}</p> : null}
									</div>
								)
							})()
						) : (
							<div className="mt-4 space-y-1 text-sm font-semibold leading-7 text-slate-800">
								<p className="font-black text-[#101010]">{newAddress.full_name}</p>
								<p>📧 {effectiveEmail || 'Sin correo'}</p>
								<p>📞 {newAddress.phone}</p>
								<p>{newAddress.line1}</p>
								<p>
									{newAddress.district} / {newAddress.province} / {newAddress.department}
								</p>
								{newAddress.reference ? (
									<p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Ref: {newAddress.reference}</p>
								) : null}
							</div>
						)}
						{placeError || placeGlobalError ? (
							<div className="mt-4 rounded-[1rem] border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold leading-7 text-rose-700">
								{placeError || placeGlobalError}
							</div>
						) : null}
					</section>

					<div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
						<button
							type="button"
							onClick={() => setStep('address')}
							className="w-full rounded-[1.4rem] border border-indigo-100 bg-white px-6 py-4 text-xs font-black uppercase tracking-[0.26em] text-[#1f2a9b] transition hover:bg-indigo-50 sm:w-auto sm:text-sm"
						>
							← Volver a dirección
						</button>
						<button
							type="submit"
							disabled={placePending}
							className="w-full rounded-[1.5rem] bg-[#1f2a9b] px-7 py-4 text-sm font-black uppercase tracking-[0.26em] text-white shadow-[0_20px_42px_rgba(31,42,155,0.28)] transition hover:bg-[#2B1F97] sm:w-auto sm:text-base disabled:bg-slate-300 disabled:shadow-none"
						>
							{placePending ? 'Reservando stock y generando pedido…' : 'Generar pedido y pagar con Yape →'}
						</button>
					</div>
					</div>
				</form>
			) : null}

			{step === 'yape' && placed ? (
				<section className="mx-auto grid w-full max-w-[1280px] gap-6">
					<div className="grid gap-6 lg:grid-cols-2">
					<div className="rounded-[1.7rem] border border-white/70 bg-gradient-to-br from-white/90 via-white/90 to-indigo-50/90 p-6 text-center shadow-[0_24px_60px_rgba(31,42,155,0.12)] sm:p-8">
						<p className="text-xs font-black uppercase tracking-[0.34em] text-[#1f2a9b]">Pedido {placed.order_number}</p>
						<p className="mt-4 text-sm font-black uppercase tracking-[0.28em] text-emerald-700">
							Listo. Ahora realiza el pago con Yape
						</p>
						<div className="mt-7 mx-auto grid place-items-center rounded-[2rem] border-4 border-[#1f2a9b]/10 bg-white p-4 shadow-[0_20px_40px_rgba(31,42,155,0.1)] sm:max-w-[360px]">
							<div className="relative h-[280px] w-[280px]">
								<Image
									src="/yape-qr.png"
									alt="QR de Yape de Sobrao Vape"
									fill
									sizes="280px"
									className="object-contain"
									priority
								/>
							</div>
						</div>
						<div className="mt-7 mx-auto grid w-full max-w-[520px] gap-4">
							<p className="text-sm font-bold uppercase tracking-[0.22em] text-slate-500">Monto exacto a pagar</p>
							<p className="text-5xl font-black text-[#1f2a9b] sm:text-7xl">{formatPEN(placed.total)}</p>
							<div className="rounded-[1.5rem] border border-indigo-100 bg-white px-5 py-4 text-left text-sm font-semibold leading-7 text-slate-800 sm:text-base">
								<p>
									Escanea este código con tu app de Yape.{' '}
									<strong className="text-[#1f2a9b]">
										Antes de confirmar el pago, verifica que el nombre que aparezca sea{' '}
										"Jeferson Pen"
									</strong>{' '}
									— así te aseguras que el pago va a la cuenta correcta.
								</p>
								<p className="mt-3">
									El QR es fijo, por lo que tienes que <strong>escribir manualmente el monto exacto</strong> dentro de tu app de Yape
									antes de confirmar. Copia el número arriba si tienes dudas.
								</p>
								<p className="mt-3">
									Tu pedido quedará <strong>en revisión</strong> hasta que cotejemos el pago en nuestra app de Yape. Te
									comunicaremos el estado de tu compra en breves.
								</p>
							</div>
						</div>
					</div>

					<div className="flex flex-col gap-5">
						<div className="order-1 rounded-[1.6rem] bg-[#d9202a] px-5 py-5 text-left text-white shadow-[0_20px_42px_rgba(217,32,42,0.28)] sm:px-6">
							<p className="text-xs font-black uppercase tracking-[0.26em] text-white/80">Envíos con Shalom</p>
							<p className="mt-2 text-xl font-black sm:text-2xl">
								{placed.free_shipping ? '¡Tu envío es gratis!' : `Costo de envío: S/ ${shalomShippingPrice.toFixed(2)}`}
							</p>
							<p className="mt-1 text-sm font-semibold leading-6 text-white/90">
								{placed.free_shipping
									? 'No tienes que pagar nada más por la entrega.'
									: isLimaDepartment
									? 'Tu entrega está dentro del departamento de Lima.'
									: 'Tu entrega está fuera del departamento de Lima.'}
							</p>
						</div>
						{initialWhatsapp ? (
							<>
							<a
								href={`https://wa.me/${initialWhatsapp}?text=${encodeURIComponent(
									`Hola Sobrao Vape, generé el pedido ${placed.order_number} por ${formatPEN(placed.total)} y quiero seguimiento, recibir mi boleta y ${placed.free_shipping ? 'coordinar mi envío gratis' : 'cotizar el envío'}.`
								)}`}
								target="_blank"
								rel="noreferrer"
								className="relative order-4 mx-auto flex w-full max-w-[390px] items-center justify-center gap-2 rounded-2xl bg-[#25D366] px-5 py-3.5 text-center text-white shadow-[0_16px_32px_rgba(37,211,102,0.28)] transition hover:brightness-105"
							>
								<svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 shrink-0 fill-current">
									<path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.347-.347.52-.52.174-.174.232-.298.347-.497.115-.198.057-.371-.058-.52-.116-.148-.652-1.57-.893-2.148-.235-.564-.474-.487-.652-.497-.169-.008-.363-.01-.557-.01-.194 0-.51.073-.776.371-.267.297-1.018.995-1.018 2.427 0 1.432 1.042 2.815 1.188 3.012.146.198 2.05 3.13 4.965 4.393.694.3 1.235.479 1.657.613.696.221 1.33.19 1.83.115.559-.083 1.758-.719 2.006-1.413.248-.694.248-1.29.173-1.414-.074-.124-.272-.198-.57-.347zM12.05 21.785h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.999-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884a9.82 9.82 0 0 1 6.988 2.898 9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.886 9.884zm8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L0 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413z" />
								</svg>
								<span className="text-sm font-black leading-5 sm:text-base">
									Gestiona tu pedido directo con nuestros asesores!
								</span>
								<svg viewBox="0 0 24 24" aria-hidden="true" className="absolute bottom-2 right-2 h-7 w-7 fill-none stroke-white/95 stroke-[1.8]">
									<path d="m8 3 9 8.1-5.1.8 2.2 5.2-2.5 1.1-2.2-5.2-3.3 3.9L8 3Z" fill="currentColor" stroke="currentColor" strokeLinejoin="round" />
									<path d="m17.5 4.5 1.8-1.8M20 9h2.5M15.7 2.8V.5" strokeLinecap="round" />
								</svg>
							</a>
							</>
						) : null}

						<div className="order-2 rounded-[1.6rem] border border-emerald-100 bg-emerald-50/70 px-5 py-5 text-left text-sm font-semibold leading-7 text-emerald-900 sm:text-base">
							<p className="text-xs font-black uppercase tracking-[0.26em] text-emerald-700">Correo enviado</p>
							<p className="mt-2">
								Enviamos la confirmación de tu reserva a{' '}
								<strong className="break-all text-[#1f2a9b]">{placed.contact_email}</strong>. Te estaremos comunicando el estado
								de tu compra en breves.
							</p>
						</div>

						<div className="order-3 rounded-[1.6rem] border border-indigo-100 bg-white px-5 py-4 text-left text-sm font-semibold leading-7 text-slate-700 sm:text-base">
							<p>
								<span className="font-black text-[#101010]">Pedido:</span>{' '}
								<span className="text-[#1f2a9b]">{placed.order_number}</span>
							</p>
							<p>
								<span className="font-black text-[#101010]">Monto:</span>{' '}
								<span className="text-[#1f2a9b]">{formatPEN(placed.total)}</span>
							</p>
							<p>
								<span className="font-black text-[#101010]">Método:</span> Yape · verificación manual
							</p>
						</div>
					</div>
					</div>

					{signupOptInShown && !isAuthenticated ? (
						<div className="rounded-[1.6rem] border border-indigo-100 bg-white p-5 text-left shadow-[0_18px_40px_rgba(31,42,155,0.08)] sm:p-7">
							<p className="text-xs font-black uppercase tracking-[0.28em] text-[#1f2a9b]">
								🎉 Guarda tus datos para la próxima compra
							</p>
							<p className="mt-3 text-sm font-semibold leading-7 text-slate-800 sm:text-base">
								¿Quieres convertir este pedido en tu cuenta permanente? Con una cuenta podrás:
							</p>
							<ul className="mt-2 space-y-1 text-sm font-semibold leading-7 text-slate-800 sm:text-base">
								<li>• Ver el estado de tu envío siempre desde este mismo navegador</li>
								<li>• Guardar direcciones y no volver a escribirlas</li>
								<li>• Ofertas exclusivas para clientes registrados</li>
							</ul>
							<div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
								<LabeledField label="Nombre para tu cuenta (se sugiere el del pedido)">
									<input
										type="text"
										value={signupName}
										placeholder={placed.contact_recipient_name || 'Tu nombre'}
										onChange={(e) => setSignupName(e.target.value)}
										className={fieldClass}
										autoComplete="name"
									/>
								</LabeledField>
								<LabeledField label="Contraseña (mínimo 6 caracteres)" required>
									<input
										type="password"
										value={signupPassword}
										onChange={(e) => setSignupPassword(e.target.value)}
										className={fieldClass}
										autoComplete="new-password"
										placeholder="••••••••"
									/>
								</LabeledField>
							</div>
							{postSignupState.status !== 'idle' ? (
								<div
									className={`mt-3 rounded-[1.2rem] px-4 py-3 text-sm font-bold ${
										postSignupState.status === 'ok'
											? 'bg-emerald-50 text-emerald-700'
											: postSignupState.status === 'error'
												? 'bg-rose-50 text-rose-700'
												: 'bg-amber-50 text-amber-700'
									}`}
								>
									{postSignupState.status === 'loading'
										? 'Creando tu cuenta…'
										: postSignupState.message}
								</div>
							) : null}
							<div className="mt-4 flex flex-col gap-3 sm:flex-row sm:justify-end">
								<button
									type="button"
									disabled={postSignupState.status === 'loading'}
									onClick={() => {
										setSignupOptInShown(false)
										setPostSignupState({ status: 'idle' })
									}}
									className="w-full rounded-[1.3rem] border border-indigo-100 bg-white px-6 py-3.5 text-xs font-black uppercase tracking-[0.22em] text-[#1f2a9b] transition hover:bg-indigo-50 sm:w-auto sm:text-sm"
								>
									No, gracias
								</button>
								<button
									type="button"
									onClick={() => startTransition(handleCreateAccount)}
									disabled={
										!placed.contact_email ||
										postSignupState.status === 'loading' ||
										postSignupState.status === 'ok' ||
										signupPassword.length < 6
									}
									className="w-full rounded-[1.4rem] bg-[#1f2a9b] px-7 py-3.5 text-xs font-black uppercase tracking-[0.24em] text-white shadow-[0_16px_32px_rgba(31,42,155,0.26)] transition hover:bg-[#2B1F97] disabled:bg-slate-300 disabled:shadow-none sm:w-auto sm:text-sm"
								>
									{postSignupState.status === 'loading'
										? 'Creando cuenta…'
										: postSignupState.status === 'ok'
											? 'Cuenta creada ✓'
											: 'Crear cuenta y guardar mis datos'}
								</button>
							</div>
						</div>
					) : null}

					<div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-center">
						<Link
							href="/tienda"
							className="inline-flex items-center justify-center rounded-[1.4rem] border border-indigo-100 bg-white px-7 py-3.5 text-xs font-black uppercase tracking-[0.24em] text-[#1f2a9b] transition hover:bg-indigo-50 sm:text-sm"
						>
							Seguir comprando
						</Link>
						<Link
							href="/"
							className="inline-flex items-center justify-center rounded-[1.4rem] bg-[#1f2a9b] px-7 py-3.5 text-xs font-black uppercase tracking-[0.24em] text-white shadow-[0_16px_32px_rgba(31,42,155,0.26)] transition hover:bg-[#2B1F97] sm:text-sm"
						>
							Volver al inicio →
						</Link>
					</div>
				</section>
			) : null}
		</div>
	)
}
