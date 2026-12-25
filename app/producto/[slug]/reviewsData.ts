import 'server-only'

import { createAdminClient } from '@/utils/supabase/admin'
import { COUNTED_STATUSES, publicName, titleForSpent, type BuyerTitle } from '@/utils/reviews'

const MAX_REVIEWS = 50

export interface ProductReviewView {
	id: string
	name: string
	title: BuyerTitle
	rating: number
	comment: string | null
	createdAt: string
	isMine: boolean
}

export interface OwnReview {
	rating: number
	comment: string | null
	/** false = el equipo la ocultó de la tienda. */
	visible: boolean
}

/** Solo opina quien ya recibió el producto, en cualquier sabor o dentro de un combo. */
export async function hasReceivedProduct(userId: string, productId: string): Promise<boolean> {
	const { count, error } = await createAdminClient()
		.from('order_items')
		.select('id, order:orders!inner(user_id,status), variant:product_variants!inner(product_id)', { count: 'exact', head: true })
		.eq('order.user_id', userId)
		.eq('order.status', 'delivered')
		.eq('variant.product_id', productId)
	if (error) throw new Error(`No se pudo comprobar la compra: ${error.message}`)
	return (count ?? 0) > 0
}

export async function getOwnReview(userId: string, productId: string): Promise<OwnReview | null> {
	const { data, error } = await createAdminClient()
		.from('product_reviews')
		.select('rating, comment, is_approved')
		.eq('product_id', productId)
		.eq('user_id', userId)
		.maybeSingle()
	if (error) throw new Error(`No se pudo leer tu reseña: ${error.message}`)
	return data ? { rating: data.rating, comment: data.comment, visible: data.is_approved } : null
}

export async function getProductReviews(productId: string, viewerId: string | null): Promise<ProductReviewView[]> {
	const admin = createAdminClient()
	const { data, error } = await admin
		.from('product_reviews')
		.select('id, user_id, rating, comment, created_at, profile:profiles(full_name)')
		.eq('product_id', productId)
		.eq('is_approved', true)
		.order('created_at', { ascending: false })
		.limit(MAX_REVIEWS)
	if (error) throw new Error(`No se pudieron cargar las opiniones: ${error.message}`)
	const rows = (data ?? []) as unknown as Array<{
		id: string
		user_id: string
		rating: number
		comment: string | null
		created_at: string
		profile: { full_name: string | null } | null
	}>
	if (!rows.length) return []

	// El monto se queda en el servidor: a la página solo llega el título.
	const spent = new Map<string, number>()
	const { data: orders } = await admin
		.from('orders')
		.select('user_id, total')
		.in('user_id', rows.map((row) => row.user_id))
		.in('status', COUNTED_STATUSES)
	for (const order of orders ?? []) spent.set(order.user_id, (spent.get(order.user_id) ?? 0) + (Number(order.total) || 0))

	return rows.map((row) => ({
		id: row.id,
		name: publicName(row.profile?.full_name),
		title: titleForSpent(spent.get(row.user_id) ?? 0),
		rating: row.rating,
		comment: row.comment,
		createdAt: row.created_at,
		isMine: row.user_id === viewerId,
	}))
}
