'use client'

import { useState } from 'react'
import Link from 'next/link'
import { MailCheck } from 'lucide-react'

import { createClient as createBrowserClient } from '@/utils/supabase/client'
import { AuthAlert, AuthField, AuthSubmit, EMAIL_RE } from '@/app/components/auth/AuthFields'

export default function RecoverForm() {
	const [email, setEmail] = useState('')
	const [pending, setPending] = useState(false)
	const [fieldError, setFieldError] = useState<string | null>(null)
	const [errorMsg, setErrorMsg] = useState<string | null>(null)
	const [sentTo, setSentTo] = useState<string | null>(null)

	async function onSubmit(e: React.FormEvent) {
		e.preventDefault()
		setErrorMsg(null)
		const emailVal = email.trim()
		if (!EMAIL_RE.test(emailVal)) {
			setFieldError('Escribe un correo válido, por ejemplo nombre@gmail.com.')
			return
		}
		setFieldError(null)
		setPending(true)
		try {
			const sb = createBrowserClient()
			const { error } = await sb.auth.resetPasswordForEmail(emailVal, {
				redirectTo: `${window.location.origin}/nueva-contrasena`,
			})
			if (error && /rate|seconds|too many/i.test(error.message)) {
				setErrorMsg('Ya pediste un enlace hace poco. Espera un minuto y vuelve a intentarlo.')
				return
			}
			// Por seguridad no decimos si el correo tiene cuenta o no.
			setSentTo(emailVal)
		} catch {
			setErrorMsg('No se pudo conectar. Revisa tu internet e inténtalo de nuevo.')
		} finally {
			setPending(false)
		}
	}

	if (sentTo) {
		return (
			<div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-6 text-center">
				<span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#1f2a9b] text-white">
					<MailCheck className="h-7 w-7" aria-hidden />
				</span>
				<h2 className="mt-4 text-3xl uppercase leading-none text-[#1f2a9b]">Revisa tu correo</h2>
				<p className="mt-2 text-[0.95rem] leading-6 text-slate-600">
					Si <strong className="break-all text-slate-900">{sentTo}</strong> tiene una cuenta, te llegará un enlace para crear tu contraseña nueva. Vence en 1 hora.
				</p>
				<p className="mt-3 text-sm text-slate-500">¿No llega? Revisa spam o promociones.</p>
				<Link
					href="/iniciar-sesion"
					className="mt-6 flex h-12 items-center justify-center rounded-xl bg-[#1f2a9b] px-4 text-base font-bold text-white transition hover:bg-[#2B1F97]"
				>
					Volver a iniciar sesión
				</Link>
			</div>
		)
	}

	return (
		<form onSubmit={onSubmit} noValidate className="space-y-4">
			{errorMsg ? <AuthAlert tone="error">{errorMsg}</AuthAlert> : null}
			<AuthField
				label="Correo electrónico"
				type="email"
				inputMode="email"
				autoComplete="email"
				autoCapitalize="none"
				value={email}
				onChange={(e) => setEmail(e.target.value)}
				placeholder="nombre@gmail.com"
				error={fieldError}
			/>
			<div className="pt-2">
				<AuthSubmit pending={pending} pendingLabel="Enviando…">
					Enviarme el enlace
				</AuthSubmit>
			</div>
			<p className="pt-2 text-center text-[0.95rem] text-slate-600">
				¿La recordaste?{' '}
				<Link href="/iniciar-sesion" className="font-bold text-[#1f2a9b] hover:underline">
					Inicia sesión
				</Link>
			</p>
		</form>
	)
}
