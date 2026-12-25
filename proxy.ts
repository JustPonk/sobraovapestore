import type { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'

import { publicOrigin } from '@/utils/publicOrigin'
import { updateSession } from '@/utils/supabase/proxy'

const GUEST_COOKIE = 'sv_guest_session'

function generateSessionId(): string {
	if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
		return (crypto as Crypto).randomUUID()
	}
	const rand = Math.random().toString(16).slice(2, 14)
	return `legacy_${Date.now().toString(36)}_${rand}`
}

export async function proxy(request: NextRequest) {
	// Supabase puede recurrir al Site URL raíz si el destino solicitado no está
	// en su lista de redirecciones. Enviar el código al mismo callback de OAuth.
	if (request.nextUrl.pathname === '/' && request.nextUrl.searchParams.has('code')) {
		const callback = new URL('/api/auth/callback', publicOrigin(request))
		request.nextUrl.searchParams.forEach((value, key) => callback.searchParams.set(key, value))
		callback.searchParams.set('next', '/tienda')
		return NextResponse.redirect(callback)
	}
	// Una sola dirección: www.sobraostore.com lleva a sobraostore.com. Las rutas
	// /api se dejan igual para no cortar inicios de sesión en curso.
	const host = (request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '').split(',')[0].trim().toLowerCase()
	if (
		host === 'www.sobraostore.com' &&
		(request.method === 'GET' || request.method === 'HEAD') &&
		!request.nextUrl.pathname.startsWith('/api/')
	) {
		return NextResponse.redirect(`https://sobraostore.com${request.nextUrl.pathname}${request.nextUrl.search}`, 308)
	}
	const baseResponse = (await updateSession(request)) ?? NextResponse.next()
	const response = (baseResponse instanceof Response ? baseResponse : NextResponse.next()) as ReturnType<typeof NextResponse.next>

	const existing = request.cookies.get(GUEST_COOKIE)?.value
	if (!existing || existing.length < 12) {
		const sessionId = generateSessionId()
		const setCookie = (res: Response, value: string) => {
			const secure = process.env.NODE_ENV === 'production'
			const cookie = [
				`${GUEST_COOKIE}=${encodeURIComponent(value)}`,
				`Path=/`,
				`Max-Age=${60 * 60 * 24 * 30}`,
				'SameSite=Lax',
				'HttpOnly',
				...(secure ? ['Secure'] : []),
			].join('; ')
			const existingCookies = (res.headers.getSetCookie?.() ?? []) as string[]
			res.headers.delete('Set-Cookie')
			for (const c of [...existingCookies, cookie]) {
				res.headers.append('Set-Cookie', c)
			}
		}
		setCookie(response, sessionId)
	}

	return response
}

export const config = {
	matcher: [
		'/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)',
	],
}
