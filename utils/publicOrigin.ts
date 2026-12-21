/**
 * Origen público del sitio (https://sobraostore.com). Detrás del proxy de
 * Hostinger, req.url llega como http://0.0.0.0:3000, así que no sirve para
 * armar redirecciones.
 */
export function publicOrigin(req: Request): string {
	const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, '')
	if (configured && /^https?:\/\//.test(configured)) return configured
	const host = req.headers.get('x-forwarded-host')?.split(',')[0]?.trim() || req.headers.get('host')?.trim()
	if (host && !/^(0\.0\.0\.0|127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) {
		const proto = req.headers.get('x-forwarded-proto')?.split(',')[0]?.trim() || 'https'
		return `${proto}://${host}`
	}
	return process.env.NODE_ENV === 'production' ? 'https://sobraostore.com' : new URL(req.url).origin
}
