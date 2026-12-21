'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

import { createClient as createBrowserClient } from '@/utils/supabase/client'
import { getRecaptchaSiteKey } from '@/utils/supabase/config'
import { useRecaptcha } from '@/app/hooks/useRecaptcha'
import {
	AuthAlert,
	AuthDivider,
	AuthField,
	AuthPasswordField,
	AuthSubmit,
	EMAIL_RE,
	GoogleButton,
} from '@/app/components/auth/AuthFields'

type FieldErrors = { email?: string; password?: string }

export default function LoginForm() {
	const router = useRouter()
	const search = useSearchParams()
	const [email, setEmail] = useState('')
	const [password, setPassword] = useState('')
	const [pending, setPending] = useState(false)
	const [, startTransition] = useTransition()
	const [errorMsg, setErrorMsg] = useState<string | null>(null)
	const [okMsg, setOkMsg] = useState<string | null>(null)
	const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
	const [googlePending, setGooglePending] = useState(false)

	const siteKey = (() => {
		try {
			return getRecaptchaSiteKey()
		} catch {
			return null
		}
	})()
	const recaptchaLoaded = useRecaptcha(siteKey)

	// Avisos que llegan en la URL (contraseña cambiada, error del enlace, etc.).
	const urlNotice = (() => {
		const m = search.get('message')
		const err = search.get('error')
		if (search.get('ok') === 'password_updated') return { tone: 'success' as const, text: 'Listo, tu contraseña se actualizó. Ya puedes iniciar sesión.' }
		if (err === 'email_pending' && m) return { tone: 'success' as const, text: m }
		if (err && m) return { tone: 'error' as const, text: m }
		return null
	})()
	const [urlNoticeDismissed, setUrlNoticeDismissed] = useState(false)

	async function onSubmit(e: React.FormEvent) {
		e.preventDefault()
		setErrorMsg(null)
		setOkMsg(null)
		setUrlNoticeDismissed(true)
		const emailVal = email.trim()
		const errors: FieldErrors = {}
		if (!EMAIL_RE.test(emailVal)) errors.email = 'Escribe un correo válido, por ejemplo nombre@gmail.com.'
		if (password.length < 6) errors.password = 'La contraseña tiene al menos 6 caracteres.'
		setFieldErrors(errors)
		if (errors.email || errors.password) return

		setPending(true)
		try {
			let captchaTok: string | null = null
			if (siteKey && recaptchaLoaded && window.grecaptcha) {
				try {
					captchaTok = await window.grecaptcha.execute(siteKey, { action: 'login' })
				} catch {
					captchaTok = null
				}
			}
			const res = await fetch('/api/auth/login', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ email: emailVal, password, captcha_token: captchaTok }),
			})
			if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) {
				setErrorMsg('No pudimos iniciar sesión en este momento. Inténtalo de nuevo en unos minutos.')
				return
			}
			const json = (await res.json()) as { ok: boolean; message?: string | null; requireEmailConfirm?: boolean }
			if (!json.ok) {
				if (json.requireEmailConfirm) {
					setOkMsg(json.message || 'Te enviamos un correo para confirmar tu cuenta. Abre el enlace y vuelve a entrar.')
					return
				}
				setErrorMsg(json.message || 'El correo o la contraseña no coinciden.')
				return
			}
			startTransition(() => {
				router.refresh()
				router.push('/tienda')
			})
		} catch {
			setErrorMsg('No se pudo conectar. Revisa tu internet e inténtalo de nuevo.')
		} finally {
			setPending(false)
		}
	}

	async function onGoogleSignIn() {
		setErrorMsg(null)
		setOkMsg(null)
		setUrlNoticeDismissed(true)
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
				setErrorMsg(error.message || 'No se pudo iniciar sesión con Google.')
				setGooglePending(false)
			}
		} catch {
			setErrorMsg('No se pudo conectar con Google. Inténtalo de nuevo.')
			setGooglePending(false)
		}
	}

	return (
		<div>
			<GoogleButton onClick={() => void onGoogleSignIn()} pending={googlePending} />

			<AuthDivider>o con tu correo</AuthDivider>

			<form onSubmit={onSubmit} noValidate className="space-y-4">
				{urlNotice && !urlNoticeDismissed ? <AuthAlert tone={urlNotice.tone}>{urlNotice.text}</AuthAlert> : null}
				{okMsg ? <AuthAlert tone="success">{okMsg}</AuthAlert> : null}
				{errorMsg ? (
					<AuthAlert tone="error">
						{errorMsg}{' '}
						<Link href="/recuperar" className="font-bold underline underline-offset-2">
							¿Olvidaste tu contraseña?
						</Link>
					</AuthAlert>
				) : null}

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
					autoComplete="current-password"
					value={password}
					onChange={(e) => setPassword(e.target.value)}
					placeholder="Tu contraseña"
					error={fieldErrors.password}
					action={
						<Link href="/recuperar" className="text-sm font-semibold text-[#1f2a9b] hover:underline">
							¿La olvidaste?
						</Link>
					}
				/>

				<div className="pt-2">
					<AuthSubmit pending={pending} pendingLabel="Entrando…">
						Iniciar sesión
					</AuthSubmit>
				</div>
			</form>

			<p className="mt-6 text-center text-[0.95rem] text-slate-600">
				¿Primera vez en Sobrao?{' '}
				<Link href="/registro" className="font-bold text-[#1f2a9b] hover:underline">
					Crea tu cuenta
				</Link>
			</p>
			<p className="mt-4 text-center text-xs leading-5 text-slate-500">
				Al continuar aceptas los{' '}
				<Link href="/terminos-y-condiciones" target="_blank" rel="noreferrer" className="underline underline-offset-2">
					Términos y Condiciones
				</Link>{' '}
				y la{' '}
				<Link href="/politica-de-privacidad" target="_blank" rel="noreferrer" className="underline underline-offset-2">
					Política de Privacidad
				</Link>
				.
			</p>
		</div>
	)
}
