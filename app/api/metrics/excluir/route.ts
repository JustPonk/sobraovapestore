import { NextResponse } from 'next/server'

import { NO_COUNT_COOKIE } from '@/utils/metrics'

/**
 * Enlace para el equipo: deja de contar las visitas de este navegador
 * (o vuelve a contarlas con ?deshacer=1). La cookie solo dice "no contar".
 */
export async function GET(req: Request) {
	const undo = new URL(req.url).searchParams.get('deshacer') === '1'
	const title = undo ? 'Este navegador vuelve a contar' : 'Listo: este navegador ya no cuenta'
	const text = undo
		? 'Tus visitas a la tienda se sumarán otra vez en el panel.'
		: 'Tus visitas a la tienda no se sumarán en el panel. Repite esto en cada celular, computadora o navegador que uses.'
	const link = undo
		? '<a href="/api/metrics/excluir">No contar este navegador</a>'
		: '<a href="/api/metrics/excluir?deshacer=1">Volver a contarlo</a>'
	const res = new NextResponse(
		`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>body{font-family:system-ui,sans-serif;max-width:28rem;margin:18vh auto 0;padding:0 1.5rem;color:#0f172a;line-height:1.5}h1{color:#1f2a9b;font-size:1.5rem;line-height:1.2}a{color:#1f2a9b;font-weight:600;margin-right:1.25rem}</style></head><body><h1>${title}</h1><p>${text}</p><p><a href="/">Ir a la tienda</a>${link}</p></body></html>`,
		{ headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } }
	)
	res.cookies.set(NO_COUNT_COOKIE, undo ? '' : '1', {
		httpOnly: true,
		sameSite: 'lax',
		secure: process.env.NODE_ENV === 'production',
		path: '/',
		maxAge: undo ? 0 : 60 * 60 * 24 * 400,
	})
	return res
}
