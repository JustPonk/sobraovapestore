/** Estados con el pago confirmado: los que suman para las metas y los títulos. */
export const COUNTED_STATUSES = ['paid', 'processing', 'shipped', 'delivered']

export const MAX_COMMENT = 600

export type BuyerTitleId = 'cliente' | 'vip' | 'magnate' | 'leyenda'
export type BuyerTitle = { id: BuyerTitleId; label: string; motto: string; from: number }

/** Título junto al nombre según lo gastado. El cliente puede elegir uno anterior: ver utils/looks.ts. */
export const BUYER_TITLES: BuyerTitle[] = [
	{ id: 'cliente', label: 'Cliente Sobrao', motto: 'Bienvenido', from: 0 },
	{ id: 'vip', label: 'VIP Sobrao', motto: 'Trato preferente', from: 150 },
	{ id: 'magnate', label: 'Magnate Sobrao', motto: 'Puro lujo', from: 300 },
	{ id: 'leyenda', label: 'Leyenda Sobrao', motto: 'Lo más alto', from: 500 },
]

/** Nombre público: «Angel Sifuentes» → «Angel S.». Nunca muestra un correo. */
export function publicName(fullName: string | null | undefined): string {
	const words = (fullName ?? '').trim().split(/\s+/).filter(Boolean)
	if (!words.length || words.some((word) => word.includes('@'))) return 'Cliente'
	const capital = (word: string) => word.charAt(0).toLocaleUpperCase('es') + word.slice(1)
	const first = capital(words[0]).slice(0, 24)
	return words[1] ? `${first} ${words[1].charAt(0).toLocaleUpperCase('es')}.` : first
}

export type ReviewInput = { rating: number; comment: string | null }

/** La calificación es obligatoria; el comentario no. */
export function parseReview(rawRating: unknown, rawComment: unknown): ReviewInput | { error: string } {
	const rating = Number(rawRating)
	if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: 'Elige de 1 a 5 estrellas.' }
	const comment = String(rawComment ?? '')
		.replace(/\r\n/g, '\n')
		.replace(/\n{3,}/g, '\n\n')
		.trim()
	if (comment.length > MAX_COMMENT) return { error: `El comentario puede tener hasta ${MAX_COMMENT} letras.` }
	return { rating, comment: comment || null }
}
