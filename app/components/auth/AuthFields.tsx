'use client'

import { useId, useState } from 'react'
import { AlertCircle, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react'

// text-base (16px) evita que iOS haga zoom al enfocar el campo.
const inputClass =
	'h-12 w-full rounded-xl border bg-white px-4 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#1f2a9b] focus:shadow-[0_0_0_4px_rgba(31,42,155,0.12)]'

export function AuthField({
	label,
	error,
	hint,
	action,
	className,
	...input
}: React.InputHTMLAttributes<HTMLInputElement> & {
	label: string
	error?: string | null
	hint?: React.ReactNode
	action?: React.ReactNode
}) {
	const id = useId()
	const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
	return (
		<div className={className}>
			<div className="mb-1.5 flex items-baseline justify-between gap-3">
				<label htmlFor={id} className="text-sm font-bold text-slate-700">
					{label}
				</label>
				{action}
			</div>
			<input
				id={id}
				aria-invalid={error ? true : undefined}
				aria-describedby={describedBy}
				className={`${inputClass} ${error ? 'border-rose-300' : 'border-slate-200'}`}
				{...input}
			/>
			{error ? (
				<p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-rose-600">
					{error}
				</p>
			) : hint ? (
				<div id={`${id}-hint`} className="mt-1.5 text-sm text-slate-500">
					{hint}
				</div>
			) : null}
		</div>
	)
}

export function AuthPasswordField(props: Omit<React.ComponentProps<typeof AuthField>, 'type'>) {
	const [visible, setVisible] = useState(false)
	const id = useId()
	const { label, error, hint, action, className, ...input } = props
	const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined
	return (
		<div className={className}>
			<div className="mb-1.5 flex items-baseline justify-between gap-3">
				<label htmlFor={id} className="text-sm font-bold text-slate-700">
					{label}
				</label>
				{action}
			</div>
			<div className="relative">
				<input
					id={id}
					type={visible ? 'text' : 'password'}
					aria-invalid={error ? true : undefined}
					aria-describedby={describedBy}
					className={`${inputClass} pr-12 ${error ? 'border-rose-300' : 'border-slate-200'}`}
					{...input}
				/>
				<button
					type="button"
					onClick={() => setVisible((v) => !v)}
					aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
					aria-pressed={visible}
					className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-slate-500 transition hover:text-[#1f2a9b] focus-visible:text-[#1f2a9b] focus-visible:outline-none"
				>
					{visible ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
				</button>
			</div>
			{error ? (
				<p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-rose-600">
					{error}
				</p>
			) : hint ? (
				<div id={`${id}-hint`} className="mt-1.5 text-sm text-slate-500">
					{hint}
				</div>
			) : null}
		</div>
	)
}

export function AuthAlert({ tone, children }: { tone: 'error' | 'success'; children: React.ReactNode }) {
	const Icon = tone === 'error' ? AlertCircle : CheckCircle2
	return (
		<div
			role={tone === 'error' ? 'alert' : 'status'}
			className={`flex gap-3 rounded-xl border px-4 py-3 text-sm leading-6 ${
				tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-emerald-200 bg-emerald-50 text-emerald-800'
			}`}
		>
			<Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
			<div>{children}</div>
		</div>
	)
}

export function AuthSubmit({ pending, children, pendingLabel }: { pending: boolean; children: React.ReactNode; pendingLabel: string }) {
	return (
		<button
			type="submit"
			disabled={pending}
			className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#1f2a9b] px-4 text-base font-bold text-white shadow-[0_12px_28px_rgba(31,42,155,0.22)] transition hover:bg-[#2B1F97] disabled:cursor-wait disabled:opacity-70"
		>
			{pending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : null}
			{pending ? pendingLabel : children}
		</button>
	)
}

export function GoogleButton({ onClick, pending, label = 'Continuar con Google' }: { onClick: () => void; pending: boolean; label?: string }) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={pending}
			className="flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-base font-bold text-slate-800 transition hover:border-indigo-200 hover:bg-indigo-50/60 disabled:cursor-wait disabled:opacity-70"
		>
			{pending ? (
				<Loader2 className="h-5 w-5 animate-spin" aria-hidden />
			) : (
				<svg viewBox="0 0 48 48" aria-hidden="true" className="h-5 w-5 shrink-0">
					<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
					<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
					<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
					<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
				</svg>
			)}
			{pending ? 'Conectando…' : label}
		</button>
	)
}

export function AuthDivider({ children }: { children: React.ReactNode }) {
	return (
		<div className="my-6 flex items-center gap-3 text-sm text-slate-400">
			<span className="h-px flex-1 bg-slate-200" />
			{children}
			<span className="h-px flex-1 bg-slate-200" />
		</div>
	)
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
