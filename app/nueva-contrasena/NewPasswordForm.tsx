'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check } from 'lucide-react'

import { createClient as createBrowserClient } from '@/utils/supabase/client'
import { AuthAlert, AuthPasswordField, AuthSubmit } from '@/app/components/auth/AuthFields'

export default function NewPasswordForm() {
	const router = useRouter()
	const [password, setPassword] = useState('')
	const [confirm, setConfirm] = useState('')
	const [pending, setPending] = useState(false)
	const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({})
	const [errorMsg, setErrorMsg] = useState<string | null>(null)
	const [expired, setExpired] = useState(false)
	const passwordOk = password.length >= 6

	async function onSubmit(e: React.FormEvent) {
		e.preventDefault()
		setErrorMsg(null)
		const next: typeof errors = {}
		if (!passwordOk) next.password = 'Usa al menos 6 caracteres.'
		if (confirm !== password) next.confirm = 'Las contraseñas no coinciden.'
		setErrors(next)
		if (next.password || next.confirm) return

		setPending(true)
		try {
			const sb = createBrowserClient()
			const { data } = await sb.auth.getUser()
			if (!data.user) {
				setExpired(true)
				return
			}
			const { error } = await sb.auth.updateUser({ password })
			if (error) {
				setErrorMsg(
					/different|same/i.test(error.message)
						? 'La contraseña nueva debe ser distinta a la anterior.'
						: 'No se pudo guardar la contraseña. Inténtalo de nuevo.'
				)
				return
			}
			router.refresh()
			router.push('/tienda')
		} catch {
			setErrorMsg('No se pudo conectar. Revisa tu internet e inténtalo de nuevo.')
		} finally {
			setPending(false)
		}
	}

	if (expired) {
		return (
			<AuthAlert tone="error">
				El enlace venció o ya se usó.{' '}
				<Link href="/recuperar" className="font-bold underline underline-offset-2">
					Pide uno nuevo
				</Link>
				.
			</AuthAlert>
		)
	}

	return (
		<form onSubmit={onSubmit} noValidate className="space-y-4">
			{errorMsg ? <AuthAlert tone="error">{errorMsg}</AuthAlert> : null}
			<AuthPasswordField
				label="Contraseña nueva"
				autoComplete="new-password"
				value={password}
				onChange={(e) => setPassword(e.target.value)}
				placeholder="Crea una contraseña"
				error={errors.password}
				hint={
					<span className={`inline-flex items-center gap-1.5 ${passwordOk ? 'font-semibold text-emerald-600' : ''}`}>
						<Check className={`h-4 w-4 ${passwordOk ? '' : 'opacity-40'}`} aria-hidden />
						Mínimo 6 caracteres
					</span>
				}
			/>
			<AuthPasswordField
				label="Repite la contraseña"
				autoComplete="new-password"
				value={confirm}
				onChange={(e) => setConfirm(e.target.value)}
				placeholder="Escríbela otra vez"
				error={errors.confirm}
			/>
			<div className="pt-2">
				<AuthSubmit pending={pending} pendingLabel="Guardando…">
					Guardar y entrar
				</AuthSubmit>
			</div>
		</form>
	)
}
