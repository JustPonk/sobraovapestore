import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { getSupportWhatsappSetting } from '@/app/actions'
import { storefrontFrameClass } from '@/app/locale/store/storeStyles'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { COUNTED_STATUSES } from '@/utils/reviews'
import type { EarnedReward, RewardTier } from '@/utils/rewards'
import { hasFreeShippingNote } from '@/utils/shipping'
import OrdersView, { type OrdersFilter, type OrderView } from './OrdersView'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
	title: 'Mis compras',
	robots: { index: false },
	description: 'Consulta el estado y detalle de tus compras en Sobrao Vape Store.',
}

const DEFAULT_SUPPORT_WHATSAPP = '51960714471'
const FILTERS: OrdersFilter[] = ['todos', 'en-curso', 'completados', 'cancelados']

type OrderRow = {
	id: string
	order_number: string
	status: string
	subtotal: number | string
	discount_total: number | string
	shipping_total: number | string
	total: number | string
	created_at: string
	notes: string | null
	coupon_code: string | null
	contact_address_line: string | null
	contact_district: string | null
	payments: { reported_at: string | null }[]
}

type OrderItemRow = {
	id: string
	order_id: string
	product_name_snapshot: string
	quantity: number
	unit_price: number | string
	variant: {
		name: string | null
		images: { image_url: string; position: number }[]
		product: { id: string; name: string; slug: string | null; image_url: string | null; brand: { name: string } | null } | null
	} | null
}

function publicImageUrl(path: string | null | undefined) {
	if (!path) return null
	if (/^https?:\/\//i.test(path)) return path
	const base = process.env.NEXT_PUBLIC_SUPABASE_URL
	return base ? `${base}/storage/v1/object/public/${path.replace(/^\/+/, '')}` : path
}

export default async function MisComprasPage({
	searchParams,
}: {
	searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}) {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()
	if (!user) redirect('/iniciar-sesion')

	const estado = (await searchParams).estado
	const filter = FILTERS.find((f) => f === estado) ?? 'todos'

	// La identidad se obtiene de la sesión verificada; nunca del navegador.
	const admin = createAdminClient()
	const ordersResult = await admin
		.from('orders')
		.select(
			'id, order_number, status, subtotal, discount_total, shipping_total, total, created_at, notes, coupon_code, contact_address_line, contact_district, payments(reported_at)'
		)
		.eq('user_id', user.id)
		.order('created_at', { ascending: false })
	const orderRows = (ordersResult.data ?? []) as OrderRow[]
	const orderIds = orderRows.map((order) => order.id)

	const [itemsResult, whatsappRes, reviewsResult, rewardsResult] = await Promise.all([
		orderIds.length
			? admin
					.from('order_items')
					.select(
						'id, order_id, product_name_snapshot, quantity, unit_price, variant:product_variants(name, images:product_variant_images(image_url,position), product:products(id,name,slug,image_url,brand:brands(name)))'
					)
					.in('order_id', orderIds)
			: Promise.resolve({ data: [] as OrderItemRow[], error: null }),
		getSupportWhatsappSetting().catch(() => ({ ok: true as const, data: null })),
		admin.from('product_reviews').select('product_id').eq('user_id', user.id),
		admin
			.from('loyalty_rewards')
			.select('id, lap, tier, delivered_at, coupon:coupons(code, uses_count, is_active)')
			.eq('user_id', user.id)
			.order('created_at', { ascending: false }),
	])
	const loadError = Boolean(ordersResult.error || itemsResult.error)

	const reviewed = new Set((reviewsResult.data ?? []).map((review) => review.product_id as string))

	const itemsByOrder = new Map<string, OrderView['items']>()
	for (const item of (itemsResult.data ?? []) as unknown as OrderItemRow[]) {
		const variant = item.variant
		const image =
			[...(variant?.images ?? [])].sort((a, b) => a.position - b.position)[0]?.image_url ?? variant?.product?.image_url
		const list = itemsByOrder.get(item.order_id) ?? []
		list.push({
			key: item.id,
			name: item.product_name_snapshot,
			flavour: variant?.name?.trim() || null,
			brand: variant?.product?.brand?.name ?? null,
			quantity: Number(item.quantity) || 0,
			unitPrice: Number(item.unit_price) || 0,
			imageUrl: publicImageUrl(image),
			href: variant?.product?.slug ? `/producto/${variant.product.slug}` : null,
			reviewed: variant?.product ? reviewed.has(variant.product.id) : false,
		})
		itemsByOrder.set(item.order_id, list)
	}

	const orders: OrderView[] = orderRows.map((order) => ({
		id: order.id,
		number: order.order_number,
		status: order.status,
		createdAt: order.created_at,
		subtotal: Number(order.subtotal) || 0,
		discount: Number(order.discount_total) || 0,
		shipping: Number(order.shipping_total) || 0,
		freeShipping: hasFreeShippingNote(order.notes),
		total: Number(order.total) || 0,
		couponCode: order.coupon_code,
		// Sin dirección guardada = el cliente eligió recojo en tienda.
		isDelivery: Boolean(order.contact_address_line),
		deliveryDistrict: order.contact_district,
		paymentReported: order.payments.some((payment) => payment.reported_at),
		items: itemsByOrder.get(order.id) ?? [],
	}))
	const spent = orders
		.filter((order) => COUNTED_STATUSES.includes(order.status))
		.reduce((sum, order) => sum + order.total, 0)
	const rewards: EarnedReward[] = (
		(rewardsResult.data ?? []) as unknown as Array<{
			id: string
			lap: number
			tier: RewardTier
			delivered_at: string | null
			coupon: { code: string; uses_count: number; is_active: boolean } | null
		}>
	).map(({ id, lap, tier, delivered_at, coupon }) => ({
		id,
		lap,
		tier,
		code: coupon?.code ?? null,
		status:
			tier === 'sorpresa'
				? delivered_at ? 'entregado' : 'pendiente'
				: coupon?.is_active && coupon.uses_count === 0 ? 'disponible' : 'usado',
	}))
	const whatsapp = ((whatsappRes.ok ? whatsappRes.data : null) ?? '').replace(/\D/g, '') || DEFAULT_SUPPORT_WHATSAPP

	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(143,104,255,0.16),transparent_28%),linear-gradient(180deg,#f9f8ff_0%,#f5f3ff_40%,#ffffff_100%)] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]">
				<Navbar />
			</div>

			<main className="pt-20 sm:pt-24">
				<section className={`${storefrontFrameClass} py-8 sm:py-12`}>
					<div className="mx-auto max-w-4xl">
						<OrdersView orders={orders} filter={filter} spent={spent} rewards={rewards} whatsapp={whatsapp} loadError={loadError} />
					</div>
				</section>
			</main>

			<Footer />
		</div>
	)
}
