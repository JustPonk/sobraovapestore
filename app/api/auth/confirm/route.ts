import { NextResponse, type NextRequest } from 'next/server'
import type { EmailOtpType } from '@supabase/supabase-js'

import { publicOrigin } from '@/utils/publicOrigin'
import { createClient as createServerClient } from '@/utils/supabase/server'

export const runtime = 'nodejs'

const TYPES: EmailOtpType[] = ['signup', 'email', 'recovery', 'invite', 'magiclink', 'email_change']

/**
 * Enlaces de los correos de Supabase (confirmar cuenta, recuperar contraseña,
 * enlace de acceso, cambio de correo). Usa token_hash, así funciona aunque el
 * enlace se abra en otro navegador o en el celular.
 */
export async function GET(req: NextRequest) {
	const origin = publicOrigin(req)
	const { searchParams } = new URL(req.url)
	const tokenHash = searchParams.get('token_hash')
	const type = searchParams.get('type') as EmailOtpType | null
	const requestedNext = searchParams.get('next') ?? '/tienda'
	const next = requestedNext.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.includes('\\') ? requestedNext : '/tienda'

	if (!tokenHash || !type || !TYPES.includes(type)) {
		return NextResponse.redirect(
			`${origin}/iniciar-sesion?error=link&message=${encodeURIComponent('El enlace no es válido. Pide uno nuevo.')}`
		)
	}

	const sb = await createServerClient()
	const { error } = await sb.auth.verifyOtp({ type, token_hash: tokenHash })
	if (error) {
		const message =
			type === 'recovery'
				? 'El enlace para cambiar tu contraseña venció o ya se usó. Pide uno nuevo desde "¿La olvidaste?".'
				: 'El enlace venció o ya se usó. Si ya confirmaste tu correo, inicia sesión.'
		return NextResponse.redirect(`${origin}/iniciar-sesion?error=link&message=${encodeURIComponent(message)}`)
	}

	return NextResponse.redirect(new URL(type === 'recovery' ? '/nueva-contrasena' : next, origin))
}
