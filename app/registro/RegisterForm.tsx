'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check, MailCheck } from 'lucide-react'

import { getRecaptchaSiteKey } from '@/utils/supabase/config'
import { useRecaptcha } from '@/app/hooks/useRecaptcha'
import { createClient as createBrowserClient } from '@/utils/supabase/client'
import {
	AuthAlert,
	AuthDivider,
	AuthField,
	AuthPasswordField,
	AuthSubmit,
	EMAIL_RE,
	GoogleButton,
} from '@/app/components/auth/AuthFields'

type FieldErrors = { name?: string; email?: string; password?: string; consent?: string }

export default function RegisterForm() {
	const [fullName, setFullName] = useState('')
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [consent, setConsent] = useState(false)
	const [pending, setPending] = useState(false)
	const [errorMsg, setErrorMsg] = useState<string | null>(null)
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
	const [sentTo, setSentTo] = useState<string | null>(null)
	const [googlePending, setGooglePending] = useState(false)

	const siteKey = (() => {
		try {
			return getRecaptchaSiteKey()
		} catch {
			return null
		}
	})()
	const recaptchaLoaded = useRecaptcha(siteKey)
	const passwordOk = password.length >= 6

	async function onSubmit(e: React.FormEvent) {
		e.preventDefault()
		setErrorMsg(null)
		const emailVal = email.trim()
		const nameVal = fullName.trim()
		const errors: FieldErrors = {}
		if (nameVal.length < 2) errors.name = 'Escribe tu nombre.'
		if (!EMAIL_RE.test(emailVal)) errors.email = 'Escribe un correo válido, por ejemplo nombre@gmail.com.'
		if (!passwordOk) errors.password = 'Usa al menos 6 caracteres.'
		if (!consent) errors.consent = 'Necesitamos que aceptes para crear tu cuenta.'
		setFieldErrors(errors)
		if (Object.keys(errors).length) return

		setPending(true)
		try {
			let captchaTok: string | null = null
			if (siteKey && recaptchaLoaded && window.grecaptcha) {
				try {
					captchaTok = await window.grecaptcha.execute(siteKey, { action: 'register' })
				} catch {
					captchaTok = null
				}
			}
			const res = await fetch('/api/auth/register', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					email: emailVal,
					password,
					full_name: nameVal,
					terms_accepted: consent,
					privacy_accepted: consent,
					captcha_token: captchaTok,
				}),
			})
			const json = (await res.json()) as { ok: boolean; message?: string | null }
			if (!json.ok) {
				setErrorMsg(json.message || 'No se pudo crear la cuenta.')
				return
			}
			setSentTo(emailVal)
		} catch {
			setErrorMsg('No se pudo conectar. Revisa tu internet e inténtalo de nuevo.')
		} finally {
			setPending(false)
		}
	}

	async function onGoogleSignIn() {
		setErrorMsg(null)
		setGooglePending(true)
		try {
			const sb = createBrowserClient()
			const { error } = await sb.auth.signInWithOAuth({
				provider: 'google',
				options: {
					redirectTo: `${window.location.origin}/api/auth/callback?next=/tienda`,
					queryParams: { prompt: 'select_account' },
				},
			})
			if (error) {
				setErrorMsg(error.message || 'No se pudo registrar con Google.')
				setGooglePending(false)
			}
		} catch {
			setErrorMsg('No se pudo conectar con Google. Inténtalo de nuevo.')
			setGooglePending(false)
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
					Te enviamos un enlace a <strong className="break-all text-slate-900">{sentTo}</strong>. Ábrelo para activar tu cuenta.
				</p>
				<p className="mt-3 text-sm leading-6 text-slate-500">
					¿No llega en 2 minutos? Revisa la carpeta de spam o promociones.
				</p>
				<div className="mt-6 grid gap-3 sm:grid-cols-2">
					<Link
						href="/iniciar-sesion"
						className="flex h-12 items-center justify-center rounded-xl bg-[#1f2a9b] px-4 text-base font-bold text-white transition hover:bg-[#2B1F97]"
					>
						Ir a iniciar sesión
					</Link>
					<button
						type="button"
						onClick={() => setSentTo(null)}
						className="flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-base font-bold text-slate-700 transition hover:bg-indigo-50"
					>
						Usar otro correo
					</button>
				</div>
			</div>
		)
	}

	return (
		<div>
			<GoogleButton onClick={() => void onGoogleSignIn()} pending={googlePending} label="Registrarme con Google" />

			<AuthDivider>o con tu correo</AuthDivider>

			<form onSubmit={onSubmit} noValidate className="space-y-4">
				{errorMsg ? (
					<AuthAlert tone="error">
						{errorMsg}
						{/ya existe/i.test(errorMsg) ? (
							<>
								{' '}
								<Link href="/iniciar-sesion" className="font-bold underline underline-offset-2">
									Iniciar sesión
								</Link>
							</>
						) : null}
					</AuthAlert>
				) : null}

				<AuthField
					label="Nombre"
					type="text"
					autoComplete="name"
					autoCapitalize="words"
					value={fullName}
					onChange={(e) => setFullName(e.target.value)}
					placeholder="Tu nombre y apellido"
					error={fieldErrors.name}
				/>

				<AuthField
					label="Correo electrónico"
					type="email"
					inputMode="email"
					autoComplete="email"
					autoCapitalize="none"
					value={email}
					onChange={(e) => setEmail(e.target.value)}
					placeholder="nombre@gmail.com"
					error={fieldErrors.email}
				/>

				<AuthPasswordField
					label="Contraseña"
					autoComplete="new-password"
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					placeholder="Crea una contraseña"
					error={fieldErrors.password}
					hint={
						<span className={`inline-flex items-center gap-1.5 ${passwordOk ? 'font-semibold text-emerald-600' : ''}`}>
							<Check className={`h-4 w-4 ${passwordOk ? '' : 'opacity-40'}`} aria-hidden />
							Mínimo 6 caracteres
						</span>
					}
				/>

				<div>
					<label className="flex cursor-pointer items-start gap-3 rounded-xl px-1 py-1">
						<input
							type="checkbox"
							checked={consent}
							onChange={(e) => setConsent(e.target.checked)}
							aria-invalid={fieldErrors.consent ? true : undefined}
							className="mt-0.5 h-5 w-5 shrink-0 accent-[#1f2a9b]"
						/>
						<span className="text-sm leading-6 text-slate-600">
							Acepto los{' '}
							<Link href="/terminos-y-condiciones" target="_blank" rel="noreferrer" className="font-bold text-[#1f2a9b] underline underline-offset-2">
								Términos y Condiciones
							</Link>{' '}
							y la{' '}
							<Link href="/politica-de-privacidad" target="_blank" rel="noreferrer" className="font-bold text-[#1f2a9b] underline underline-offset-2">
								Política de Privacidad
							</Link>{' '}
							(Ley 29733).
						</span>
					</label>
					{fieldErrors.consent ? <p className="mt-1 pl-9 text-sm font-medium text-rose-600">{fieldErrors.consent}</p> : null}
				</div>

				<div className="pt-2">
					<AuthSubmit pending={pending} pendingLabel="Creando tu cuenta…">
						Crear cuenta
					</AuthSubmit>
				</div>
			</form>

			<p className="mt-6 text-center text-[0.95rem] text-slate-600">
				¿Ya tienes cuenta?{' '}
				<Link href="/iniciar-sesion" className="font-bold text-[#1f2a9b] hover:underline">
					Inicia sesión
				</Link>
			</p>
			<p className="mt-4 text-center text-xs leading-5 text-slate-500">
				Si te registras con Google, aceptas los mismos Términos y Política de Privacidad.
			</p>
		</div>
	)
}
