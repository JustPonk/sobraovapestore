import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PackageOpen, ShoppingBag } from 'lucide-react'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { storefrontFrameClass } from '@/app/locale/store/storeStyles'
import { formatDateTimeLima, formatPEN } from '@/utils/format'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = {
	title: 'Mis compras | Sobrao Vape Store',
	description: 'Consulta el estado y detalle de tus compras en Sobrao Vape Store.',
}

const statusLabels: Record<string, string> = {
	pending: 'Pendiente',
	paid: 'Pagado',
	processing: 'En preparación',
	shipped: 'Enviado',
	delivered: 'Entregado',
	cancelled: 'Cancelado',
	refunded: 'Reembolsado',
}

const statusClasses: Record<string, string> = {
	pending: 'bg-amber-100 text-amber-800',
	paid: 'bg-sky-100 text-sky-800',
	processing: 'bg-violet-100 text-violet-800',
	shipped: 'bg-indigo-100 text-indigo-800',
	delivered: 'bg-emerald-100 text-emerald-800',
	cancelled: 'bg-rose-100 text-rose-800',
	refunded: 'bg-slate-200 text-slate-700',
}

type Order = {
	id: string
	order_number: string
	status: string
	total: number | string
	discount_total: number | string
	created_at: string
}

type OrderItem = {
	order_id: string
	product_name_snapshot: string
	quantity: number
	unit_price: number | string
	variant: { name: string | null; images: { image_url: string; position: number }[]; product: { name: string; image_url: string | null; brand: { name: string } | null } | null } | null
}

export default async function MisComprasPage() {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()
	if (!user) redirect('/iniciar-sesion')

	// La identidad se obtiene de la sesión verificada; nunca del navegador.
	const admin = createAdminClient()
	const ordersResult = await admin
		.from('orders')
		.select('id, order_number, status, total, discount_total, created_at')
		.eq('user_id', user.id)
		.order('created_at', { ascending: false })
	const orders = (ordersResult.data ?? []) as Order[]
	const spent = orders.filter(order => ['paid', 'processing', 'shipped', 'delivered'].includes(order.status)).reduce((sum, order) => sum + (Number(order.total) || 0), 0)
	const orderIds = orders.map((order) => order.id)
	const itemsResult = orderIds.length
		? await admin
				.from('order_items')
				.select('order_id, product_name_snapshot, quantity, unit_price, variant:product_variants(name, images:product_variant_images(image_url,position), product:products(name,image_url,brand:brands(name)))')
				.in('order_id', orderIds)
		: { data: [] as OrderItem[] }
	const couponResult = orderIds.length ? await admin.from('coupon_redemptions').select('order_id, coupon:coupons(code)').in('order_id', orderIds) : { data: [], error: null }
	const coupons = new Map<string, string>()
	for (const row of (couponResult.data ?? []) as unknown as Array<{ order_id: string; coupon: { code: string } | { code: string }[] | null }>) {
		const coupon = Array.isArray(row.coupon) ? row.coupon[0] : row.coupon
		if (coupon?.code) coupons.set(row.order_id, coupon.code)
	}
	const loadError = Boolean(ordersResult.error || ('error' in itemsResult && itemsResult.error))
	const itemsByOrder = new Map<string, OrderItem[]>()
	for (const item of (itemsResult.data ?? []) as unknown as OrderItem[]) {
		const items = itemsByOrder.get(item.order_id) ?? []
		items.push(item)
		itemsByOrder.set(item.order_id, items)
	}

	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(143,104,255,0.16),transparent_28%),linear-gradient(180deg,#f9f8ff_0%,#f5f3ff_40%,#ffffff_100%)] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]">
				<Navbar />
			</div>

			<main className="pt-20 sm:pt-24">
				<section className={`${storefrontFrameClass} py-8 sm:py-12`}>
					<div className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-9">
						<div>
							<p className="text-xs font-black uppercase tracking-[0.25em] text-[#ff4f79]">Mi cuenta</p>
							<h1 className="mt-2 text-3xl font-black uppercase tracking-[0.02em] text-[#1f2a9b] sm:text-5xl">
								Mis compras
							</h1>
							<p className="mt-2 text-sm font-medium text-slate-600">Revisa el estado y detalle de tus pedidos.</p>
						</div>
						<aside aria-label="Metas de compras" className="w-full max-w-lg rounded-xl bg-[#3b3192] px-5 py-2.5 text-[#f0efff] shadow-md">
							<div className="mb-2 flex justify-between gap-4 text-xs font-bold"><span>Tu progreso</span><span>{formatPEN(spent)} / S/ 350</span></div>
							<div className="relative h-2 rounded-full bg-white/20" role="progressbar" aria-label="Total acumulado de compras" aria-valuemin={0} aria-valuemax={350} aria-valuenow={Math.min(spent, 350)}><div className="relative h-full overflow-hidden rounded-full bg-[#FF4F79] transition-[width] duration-700" style={{ width: `${Math.min(100, Math.max(0, spent / 350 * 100))}%` }}><span aria-hidden="true" className="purchase-progress-shimmer absolute inset-0" /></div>{[50,75,100].map(point => <span key={point} className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#3b3192] bg-[#DEDCFF]" style={{ left: `${point}%` }} />)}</div>
							<div className="relative mt-1.5 h-7 text-center text-[9px] font-bold leading-tight sm:text-[10px]"><span className="absolute left-1/2 w-20 -translate-x-1/2">S/ 175<br />Envío gratis</span><span className="absolute left-3/4 w-20 -translate-x-1/2">S/ 262.50<br />Cupón</span><span className="absolute right-0 w-16">S/ 350<br />Sorpresa</span></div>
						</aside>
						<Link
							href="/tienda"
							className="rounded-xl bg-[#1f2a9b] px-4 py-3 text-xs font-black uppercase tracking-[0.12em] text-white transition hover:bg-[#2b1f97]"
						>
							Ir a la tienda
						</Link>
					</div>

					{loadError ? (
						<p role="alert" className="rounded-xl bg-rose-50 p-5 text-sm font-semibold text-rose-800">No pudimos cargar tus compras. Inténtalo nuevamente más tarde.</p>
					) : orders.length ? (
						<div className="space-y-4">
							{orders.map((order) => {
								const items = itemsByOrder.get(order.id) ?? []
								return (
									<article key={order.id} className="rounded-[1.5rem] border border-indigo-100 bg-white p-5 shadow-[0_14px_35px_rgba(31,42,155,0.08)] sm:p-6">
										<div className="flex flex-wrap items-start justify-between gap-4">
											<div className="flex gap-3">
												<div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-[#1f2a9b]">
													<ShoppingBag className="h-5 w-5" />
												</div>
												<div>
													<p className="text-base font-black text-slate-900">Pedido {order.order_number}</p>
													<p className="mt-1 text-xs font-medium text-slate-500">{formatDateTimeLima(order.created_at)}</p>
												</div>
											</div>
											<div className="text-right">
												<span className={`inline-flex rounded-full px-3 py-1 text-[0.68rem] font-black uppercase tracking-[0.08em] ${statusClasses[order.status] ?? statusClasses.pending}`}>
													{statusLabels[order.status] ?? 'Pendiente'}
												</span>
												<p className="mt-2 text-xl font-black text-[#1f2a9b]">{formatPEN(order.total)}</p>
											</div>
										</div>
										{items.length ? <div className="mt-5 overflow-x-auto border-t border-indigo-50 pt-4"><table className="w-full min-w-[760px] text-left text-sm text-slate-700"><thead className="text-xs uppercase text-slate-500"><tr><th className="p-2">Producto</th><th className="p-2">Marca</th><th className="p-2">Sabor</th><th className="p-2">Precio</th><th className="p-2">Cantidad</th><th className="p-2">Cupón usado</th><th className="p-2">Descuento</th><th className="p-2">Total del pedido</th><th className="p-2">Fecha y hora</th></tr></thead><tbody>{items.map((item, index) => {
											const variant = item.variant
											const image = [...(variant?.images ?? [])].sort((a, b) => a.position - b.position)[0]?.image_url ?? variant?.product?.image_url
											const imageUrl = image && !/^https?:\/\//i.test(image) && process.env.NEXT_PUBLIC_SUPABASE_URL ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${image.replace(/^\/+/, '')}` : image
											return <tr key={`${item.order_id}-${index}`} className="border-t border-indigo-50"><td className="p-2"><div className="flex min-w-[180px] items-center gap-3">{imageUrl ? <img src={imageUrl} alt="" className="h-14 w-14 rounded-lg bg-indigo-50 object-contain" /> : <span className="h-14 w-14 rounded-lg bg-indigo-50" />}<span>{item.product_name_snapshot}</span></div></td><td className="p-2">{variant?.product?.brand?.name ?? '—'}</td><td className="p-2">{variant?.name || '—'}</td><td className="p-2 whitespace-nowrap">{formatPEN(item.unit_price)}</td><td className="p-2">{item.quantity}</td><td className="p-2">{coupons.get(order.id) ?? '—'}</td><td className="p-2 whitespace-nowrap">{formatPEN(order.discount_total)}</td><td className="p-2 whitespace-nowrap">{formatPEN(order.total)}</td><td className="p-2 whitespace-nowrap">{formatDateTimeLima(order.created_at)}</td></tr>
										})}</tbody></table></div> : null}
									</article>
								)
							})}
						</div>
					) : (
						<div className="grid min-h-64 place-items-center rounded-[1.5rem] border border-dashed border-indigo-200 bg-white/70 p-8 text-center">
							<div>
								<PackageOpen className="mx-auto h-10 w-10 text-[#1f2a9b]" />
								<h2 className="mt-4 text-xl font-black text-slate-900">Aún no tienes compras registradas</h2>
								<p className="mt-2 text-sm text-slate-600">Cuando hagas una compra con tu cuenta, aparecerá aquí.</p>
							</div>
						</div>
					)}
				</section>
			</main>

			<Footer />
		</div>
	)
}
