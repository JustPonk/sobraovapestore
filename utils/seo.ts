import type { Metadata } from 'next'

export const SITE_NAME = 'Sobrao Vape Store'
const DEFAULT_IMAGE = { url: '/og-sobrao.jpg', width: 1200, height: 630, alt: SITE_NAME }

/** Texto en una sola línea, cortado en una palabra completa. */
export function clip(text: string, max = 160): string {
	const clean = text.replace(/\s+/g, ' ').trim()
	if (clean.length <= max) return clean
	const cut = clean.slice(0, max - 1)
	const space = cut.lastIndexOf(' ')
	return `${(space > max / 2 ? cut.slice(0, space) : cut).replace(/[\s,.;:—-]+$/, '')}…`
}

/** La descripción del catálogo, o la de respaldo si está vacía o es muy corta ("XD"). */
export function describe(text: string | null | undefined, fallback: string): string {
	const clean = clip(text ?? '')
	return clean.length >= 30 ? clean : clip(fallback)
}

/** ¿Es un texto de relleno que Google no debería mostrar? */
export function isPlaceholder(...texts: string[]): boolean {
	return texts.some((text) => /lorem ipsum/i.test(text))
}

/** Foto reducida: las originales pesan más de 1 MB y WhatsApp no las muestra. */
export function shareImage(src: string | null | undefined): string | null {
	if (!src || !/^https:\/\//.test(src)) return null
	let url = src
	try {
		url = new URL(src).href
	} catch {
		return null
	}
	return `/_next/image?url=${encodeURIComponent(url)}&w=1080&q=75`
}

/**
 * Metadata completa de una página pública. Next reemplaza `openGraph` y
 * `twitter` enteros (no los combina), así que cada página declara los suyos.
 */
export function pageMetadata({
	title,
	description,
	path,
	image,
	absoluteTitle = false,
	type = 'website',
}: {
	title: string
	description: string
	path: string
	image?: string | null
	absoluteTitle?: boolean
	type?: 'website' | 'article'
}): Metadata {
	const fullTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`
	const photo = shareImage(image)
	const images = [photo ? { url: photo, alt: title } : DEFAULT_IMAGE]
	return {
		title: { absolute: fullTitle },
		description,
		alternates: { canonical: path },
		openGraph: { type, locale: 'es_PE', url: path, siteName: SITE_NAME, title: fullTitle, description, images },
		twitter: { card: photo ? 'summary' : 'summary_large_image', title: fullTitle, description, images },
	}
}
