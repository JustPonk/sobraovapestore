/** Marca los navegadores del equipo, cuyas visitas no se cuentan. */
export const NO_COUNT_COOKIE = 'sv_no_contar'

export type MetricEvent = { event: 'visit' | 'product' | 'cart' | 'checkout'; key: string }

const SOURCES: Array<[RegExp, string]> = [
	[/(^|\.)google\./, 'google'],
	[/(^|\.)instagram\.com$/, 'instagram'],
	[/(^|\.)tiktok\.com$/, 'tiktok'],
	[/(^|\.)(facebook\.com|fb\.com)$/, 'facebook'],
]

/** Origen de la visita; null si venía navegando dentro de la tienda. */
export function visitSource(referrer: string, ownHost: string): string | null {
	if (!referrer) return 'directo'
	try {
		const { hostname } = new URL(referrer)
		if (hostname === ownHost) return null
		return SOURCES.find(([re]) => re.test(hostname))?.[1] ?? 'otros'
	} catch {
		return 'otros'
	}
}

export function pageMetric(pathname: string): MetricEvent | null {
	const product = pathname.match(/^\/producto\/([a-z0-9-]{1,120})\/?$/i)
	if (product) return { event: 'product', key: product[1] }
	if (pathname === '/carrito') return { event: 'cart', key: '' }
	if (pathname === '/checkout') return { event: 'checkout', key: '' }
	return null
}

const VISIT_KEYS = new Set(['directo', 'google', 'instagram', 'tiktok', 'facebook', 'otros'])

/** Acepta solo los eventos conocidos: el navegador no puede escribir otra cosa. */
export function parseMetric(input: unknown): MetricEvent | null {
	const { event, key } = (input ?? {}) as Record<string, unknown>
	if (typeof key !== 'string') return null
	if (event === 'visit') return VISIT_KEYS.has(key) ? { event, key } : null
	if (event === 'product') return /^[a-z0-9-]{1,120}$/i.test(key) ? { event, key } : null
	if (event === 'cart' || event === 'checkout') return key === '' ? { event, key } : null
	return null
}
