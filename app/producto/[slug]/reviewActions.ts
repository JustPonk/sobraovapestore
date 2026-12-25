'use server'

import { refresh } from 'next/cache'

import { createAdminClient } from '@/utils/supabase/admin'
import { createClient } from '@/utils/supabase/server'
import { parseReview } from '@/utils/reviews'

import { getOwnReview, hasReceivedProduct } from './reviewsData'

export interface ReviewState {
	ok: boolean
	message: string
}

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

async function sessionUserId() {
	const supabase = await createClient()
	const { data } = await supabase.auth.getUser()
	return data.user?.id ?? null
}

export async function saveReview(_prev: ReviewState | null, formData: FormData): Promise<ReviewState> {
	const productId = String(formData.get('product_id') ?? '')
	const review = parseReview(formData.get('rating'), formData.get('comment'))
	if ('error' in review) return { ok: false, message: review.error }
	if (!UUID.test(productId)) return { ok: false, message: 'No encontramos este producto.' }

	// La identidad sale de la sesión y la compra se comprueba aquí, nunca en el navegador.
	const userId = await sessionUserId()
	if (!userId) return { ok: false, message: 'Tu sesión terminó. Vuelve a iniciar sesión.' }

	try {
		if (!(await hasReceivedProduct(userId, productId))) {
			return { ok: false, message: 'Podrás calificarlo cuando recibas tu pedido.' }
		}
		const table = createAdminClient().from('product_reviews')
		const { error } = (await getOwnReview(userId, productId))
			? // No toca is_approved: una reseña ocultada por el equipo sigue oculta.
				await table
					.update({ ...review, updated_at: new Date().toISOString() })
					.eq('user_id', userId)
					.eq('product_id', productId)
			: await table.insert({ ...review, user_id: userId, product_id: productId, is_approved: true })
		if (error) throw new Error(error.message)
	} catch (error) {
		console.error('[saveReview]', error)
		return { ok: false, message: 'No se pudo guardar. Inténtalo de nuevo.' }
	}
	refresh()
	return { ok: true, message: '¡Gracias! Guardamos tu calificación.' }
}

export async function deleteReview(productId: string): Promise<ReviewState> {
	const userId = await sessionUserId()
	if (!userId || !UUID.test(productId)) return { ok: false, message: 'Tu sesión terminó. Vuelve a iniciar sesión.' }
	try {
		const own = await getOwnReview(userId, productId)
		// Si el equipo la ocultó no se borra: así no se puede volver a publicar desde cero.
		if (own && !own.visible) return { ok: false, message: 'Esta reseña fue ocultada por el equipo.' }
		const { error } = await createAdminClient().from('product_reviews').delete().eq('user_id', userId).eq('product_id', productId)
		if (error) throw new Error(error.message)
	} catch (error) {
		console.error('[deleteReview]', error)
		return { ok: false, message: 'No se pudo borrar. Inténtalo de nuevo.' }
	}
	refresh()
	return { ok: true, message: 'Borramos tu reseña.' }
}
