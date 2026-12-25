/** Estados con el pago confirmado: los que suman para las metas y los títulos. */
export const COUNTED_STATUSES = ['paid', 'processing', 'shipped', 'delivered']

export const MAX_COMMENT = 600

export type BuyerTitleId = 'cliente' | 'fan' | 'pro' | 'leyenda'
export type BuyerTitle = { id: BuyerTitleId; label: string; from: number }

/** Título junto al nombre según lo gastado. Mismos montos que las metas de «Mis compras». */
export const BUYER_TITLES: BuyerTitle[] = [
	{ id: 'cliente', label: 'Cliente Sobrao', from: 0 },
	{ id: 'fan', label: 'Fan Sobrao', from: 175 },
	{ id: 'pro', label: 'Pro Sobrao', from: 262.5 },
	{ id: 'leyenda', label: 'Leyenda Sobrao', from: 350 },
]

export function titleForSpent(spent: number): BuyerTitle {
	return BUYER_TITLES.findLast((title) => spent >= title.from) ?? BUYER_TITLES[0]
}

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
