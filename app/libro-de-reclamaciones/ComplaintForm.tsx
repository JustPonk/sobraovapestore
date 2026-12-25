'use client'

import { useRef, useState, useTransition, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { CircleCheck, Printer } from 'lucide-react'

import { DOCUMENT_TYPES, RESPONSE_BUSINESS_DAYS, type ComplaintErrors, type ComplaintInput } from '@/utils/complaints'
import { formatPEN } from '@/utils/format'

import { submitComplaint, type ComplaintResult } from './actions'

const FIELD =
	'w-full rounded-xl border border-slate-400 bg-white px-3.5 py-3 text-base text-slate-900 focus:border-[#1f2a9b] focus:outline-3 focus:outline-[#1f2a9b]/25 aria-invalid:border-rose-600'
const BUTTON = 'inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-[#1f2a9b] px-8 text-lg font-bold! text-white! transition enabled:hover:bg-[#2b1f97] disabled:opacity-60'

const KINDS = [
	{ value: 'reclamo', label: 'Reclamo', help: 'No estás conforme con el producto o el servicio.' },
	{ value: 'queja', label: 'Queja', help: 'Estás descontento con la atención que recibiste.' },
]

type Key = keyof ComplaintInput

function Field({ name, label, optional, error, children }: { name: Key; label: string; optional?: boolean; error?: string; children: ReactNode }) {
	return (
		<div>
			<label htmlFor={name} className="mb-1.5 block font-bold text-slate-900">
				{label}
				{optional ? <span className="font-normal text-slate-600"> (opcional)</span> : null}
			</label>
			{children}
			{error ? <p id={`${name}-error`} className="mt-1.5 text-sm font-bold text-rose-700">{error}</p> : null}
		</div>
	)
}

function Section({ title, children }: { title: string; children: ReactNode }) {
	return (
		<fieldset className="min-w-0 space-y-5">
			<legend className="mb-4 w-full border-b border-[#1f2a9b]/20 pb-2 text-2xl font-black text-[#1f2a9b]">{title}</legend>
			{children}
		</fieldset>
	)
}

export function Sheet({ result }: { result: Extract<ComplaintResult, { ok: true }> }) {
	const { data } = result
	const rows: Array<[string, string | null]> = [
		['Fecha', result.date],
		['Tipo', data.kind === 'reclamo' ? 'Reclamo' : 'Queja'],
		['Consumidor', data.full_name],
		['Documento', `${data.document_type} ${data.document_number}`],
		['Domicilio', data.address],
		['Teléfono', data.phone],
		['Correo', data.email],
		['Padre, madre o apoderado', data.guardian_name],
		[data.item_type === 'producto' ? 'Producto' : 'Servicio', data.item_description],
		['Número de pedido', data.order_number],
		['Monto reclamado', data.amount !== null ? formatPEN(data.amount) : null],
		['Detalle', data.detail],
		['Lo que pides', data.request],
	]
	return (
		<div className="mt-8 space-y-6">
			<div role="status" className="flex gap-3 rounded-2xl bg-emerald-100 p-5 text-emerald-950 print:hidden">
				<CircleCheck className="mt-0.5 h-6 w-6 shrink-0" aria-hidden="true" />
				<p className="leading-relaxed">
					<strong className="block text-lg">Registramos tu {data.kind}</strong>
					{result.emailed
						? `Enviamos una copia a ${data.email}. `
						: 'No pudimos enviarte la copia por correo: guárdala desde aquí. '}
					Te responderemos en un máximo de {RESPONSE_BUSINESS_DAYS} días hábiles.
				</p>
			</div>
			<section aria-labelledby="hoja" className="rounded-2xl border border-[#1f2a9b]/20 bg-white p-5 sm:p-8 print:border-0 print:p-0">
				<h2 id="hoja" className="text-2xl font-black text-[#1f2a9b]">Hoja de reclamación {result.code}</h2>
				<dl className="mt-4 divide-y divide-slate-200">
					{rows.map(([label, value]) =>
						value ? (
							<div key={label} className="grid gap-1 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
								<dt className="font-bold text-slate-900">{label}</dt>
								<dd className="whitespace-pre-line text-slate-700 [overflow-wrap:anywhere]">{value}</dd>
							</div>
						) : null
					)}
				</dl>
			</section>
			<button type="button" onClick={() => window.print()} className={`${BUTTON} w-full sm:w-auto print:hidden`}>
				<Printer className="h-5 w-5" aria-hidden="true" />
				Imprimir o guardar en PDF
			</button>
		</div>
	)
}

export default function ComplaintForm() {
	const formRef = useRef<HTMLFormElement>(null)
	const [result, setResult] = useState<ComplaintResult | null>(null)
	const [pending, start] = useTransition()

	if (result?.ok) return <Sheet result={result} />
	const errors: ComplaintErrors = result?.errors ?? {}

	// Sin `action`: React vaciaría el formulario al volver con errores.
	const submit = (event: FormEvent<HTMLFormElement>) => {
		event.preventDefault()
		const data = new FormData(event.currentTarget)
		start(async () => {
			const next = await submitComplaint(data).catch(() => ({ ok: false as const, message: 'No pudimos enviarlo. Revisa tu conexión e inténtalo de nuevo.' }))
			setResult(next)
			if (next.ok) window.scrollTo({ top: 0 })
			else if ('errors' in next && next.errors) {
				const wrong = next.errors
				const first = Array.from(formRef.current?.elements ?? []).find((el) => (el.getAttribute('name') ?? '') in wrong)
				;(first as HTMLElement | undefined)?.focus()
			}
		})
	}

	const invalid = (name: Key) => ({ 'aria-invalid': errors[name] ? true : undefined, 'aria-describedby': errors[name] ? `${name}-error` : undefined })
	const input = (name: Key, label: string, props: InputHTMLAttributes<HTMLInputElement> = {}, optional = false) => (
		<Field name={name} label={label} optional={optional} error={errors[name]}>
			<input id={name} name={name} className={FIELD} required={!optional} {...invalid(name)} {...props} />
		</Field>
	)

	return (
		<form ref={formRef} onSubmit={submit} noValidate className="mt-9 space-y-10">
			<Section title="1. Tus datos">
				{input('full_name', 'Nombre completo', { autoComplete: 'name', maxLength: 120 })}
				<div className="grid gap-5 sm:grid-cols-2">
					<Field name="document_type" label="Tipo de documento" error={errors.document_type}>
						<select id="document_type" name="document_type" className={FIELD} defaultValue="DNI" {...invalid('document_type')}>
							{DOCUMENT_TYPES.map((type) => <option key={type}>{type}</option>)}
						</select>
					</Field>
					{input('document_number', 'Número de documento', { autoComplete: 'off', maxLength: 20 })}
					{input('phone', 'Teléfono', { type: 'tel', autoComplete: 'tel', maxLength: 20 })}
					{input('email', 'Correo', { type: 'email', autoComplete: 'email', maxLength: 160 })}
				</div>
				{input('address', 'Domicilio', { autoComplete: 'street-address', maxLength: 200 })}
				{input('guardian_name', 'Padre, madre o apoderado, si el consumidor es menor de edad', { autoComplete: 'off', maxLength: 120 }, true)}
			</Section>

			<Section title="2. Lo que compraste">
				<div className="flex gap-6">
					{[['producto', 'Producto'], ['servicio', 'Servicio']].map(([value, label]) => (
						<label key={value} className="flex min-h-11 items-center gap-2.5">
							<input type="radio" name="item_type" value={value} defaultChecked={value === 'producto'} className="h-5 w-5 accent-[#1f2a9b]" />
							{label}
						</label>
					))}
				</div>
				{input('item_description', 'Descripción del producto o servicio', { maxLength: 300 })}
				<div className="grid gap-5 sm:grid-cols-2">
					{input('order_number', 'Número de pedido', { autoComplete: 'off', maxLength: 40 }, true)}
					{input('amount', 'Monto reclamado en soles', { inputMode: 'decimal', autoComplete: 'off', maxLength: 14 }, true)}
				</div>
			</Section>

			<Section title="3. Tu reclamo o queja">
				<div className="grid gap-3 sm:grid-cols-2">
					{KINDS.map((kind) => (
						<label key={kind.value} className="flex cursor-pointer gap-3 rounded-xl border border-slate-400 bg-white p-4 has-checked:border-[#1f2a9b] has-checked:bg-[#ece7ff]">
							<input type="radio" name="kind" value={kind.value} className="mt-0.5 h-5 w-5 shrink-0 accent-[#1f2a9b]" {...invalid('kind')} />
							<span>
								<strong className="block">{kind.label}</strong>
								<span className="text-slate-700">{kind.help}</span>
							</span>
						</label>
					))}
				</div>
				{errors.kind ? <p id="kind-error" className="text-sm font-bold text-rose-700">{errors.kind}</p> : null}
				<Field name="detail" label="¿Qué pasó?" error={errors.detail}>
					<textarea id="detail" name="detail" rows={5} maxLength={3000} className={FIELD} {...invalid('detail')} />
				</Field>
				<Field name="request" label="¿Qué solución pides?" error={errors.request}>
					<textarea id="request" name="request" rows={3} maxLength={1500} className={FIELD} {...invalid('request')} />
				</Field>
			</Section>

			<input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute left-[-9999px] h-px w-px" />

			<div className="space-y-4">
				<ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
					<li>Responderemos en un plazo máximo de {RESPONSE_BUSINESS_DAYS} días hábiles.</li>
					<li>Formular un reclamo no impide acudir a otras vías de solución de controversias ni es requisito previo para denunciar ante el Indecopi.</li>
					<li>Usaremos tus datos solo para atender esta hoja.</li>
				</ul>
				<p role="alert" className="font-bold text-rose-700 empty:hidden">{!pending && result && !result.ok ? result.message : ''}</p>
				<button type="submit" disabled={pending} className={`${BUTTON} w-full sm:w-auto`}>
					{pending ? 'Enviando…' : 'Enviar hoja de reclamación'}
				</button>
			</div>
		</form>
	)
}
