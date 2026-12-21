import { NextResponse, type NextRequest } from 'next/server'

import { publicOrigin } from '@/utils/publicOrigin'
import { createClient as createServerClient } from '@/utils/supabase/server'

export const runtime = 'nodejs'

export async function GET(req: NextRequest) {
	const { searchParams } = new URL(req.url)
	const origin = publicOrigin(req)
	const code = searchParams.get('code')
	const requestedNext = searchParams.get('next') ?? '/tienda'
	const next = requestedNext.startsWith('/') && !requestedNext.startsWith('//') && !requestedNext.includes('\\') ? requestedNext : '/tienda'

	if (!code) {
		return NextResponse.redirect(
			`${origin}/iniciar-sesion?error=no_code&message=No%20se%20recibi%C3%B3%20c%C3%B3digo%20de%20verificaci%C3%B3n`
		)
	}

	const sb = await createServerClient()
	const { error } = await sb.auth.exchangeCodeForSession(code)

	if (error && /code verifier|code challenge|flow state/i.test(error.message || '')) {
		return NextResponse.redirect(
			`${origin}/iniciar-sesion?error=email_pending&message=${encodeURIComponent('Tu correo quedó confirmado. Inicia sesión para continuar.')}`
		)
	}

	if (error) {
		const msg = encodeURIComponent(error.message || 'Error al iniciar sesión.')
		return NextResponse.redirect(
			`${origin}/iniciar-sesion?error=auth_callback&message=${msg}`
		)
	}

	return NextResponse.redirect(new URL(next, origin))
}
