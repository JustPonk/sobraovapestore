import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { PackageOpen, ShoppingBag } from 'lucide-react'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { storefrontFrameClass } from '@/app/locale/store/storeStyles'
import { formatDateTimeLima, formatPEN } from '@/utils/format'
import { createClient } from '@/utils/supabase/server'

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
	created_at: string
}

type OrderItem = {
	order_id: string
	product_name_snapshot: string
	quantity: number
}

export default async function MisComprasPage() {
	const supabase = await createClient()
	const {
		data: { user },
	} = await supabase.auth.getUser()
	if (!user) redirect('/iniciar-sesion')

	const ordersResult = await supabase
		.from('orders')
		.select('id, order_number, status, total, created_at')
		.eq('user_id', user.id)
		.order('created_at', { ascending: false })
	const orders = (ordersResult.data ?? []) as Order[]
	const orderIds = orders.map((order) => order.id)
	const itemsResult = orderIds.length
		? await supabase
				.from('order_items')
				.select('order_id, product_name_snapshot, quantity')
				.in('order_id', orderIds)
		: { data: [] as OrderItem[] }
	const itemsByOrder = new Map<string, OrderItem[]>()
	for (const item of (itemsResult.data ?? []) as OrderItem[]) {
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
						<Link
							href="/tienda"
							className="rounded-xl bg-[#1f2a9b] px-4 py-3 text-xs font-black uppercase tracking-[0.12em] text-white transition hover:bg-[#2b1f97]"
						>
							Ir a la tienda
						</Link>
					</div>

					{orders.length ? (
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
										{items.length ? (
											<ul className="mt-5 space-y-2 border-t border-indigo-50 pt-4 text-sm text-slate-700">
												{items.map((item, index) => (
													<li key={`${item.order_id}-${index}`} className="flex justify-between gap-4">
														<span>{item.product_name_snapshot}</span>
														<span className="shrink-0 font-bold text-slate-500">x{item.quantity}</span>
													</li>
												))}
											</ul>
										) : null}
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
