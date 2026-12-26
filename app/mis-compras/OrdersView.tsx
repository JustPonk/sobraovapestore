import Link from 'next/link'
import { Check, CircleHelp, MapPin, PackageOpen, Star, Store, Ticket, Truck, XCircle } from 'lucide-react'

import { formatDateTimeLima, formatPEN } from '@/utils/format'
import type { EarnedReward } from '@/utils/rewards'
import ProgresoCompras from './ProgresoCompras'
import MisPremios from './MisPremios'

/* ---------- datos que la página entrega a la vista ---------- */

export type OrderItemView = {
	key: string
	name: string
	flavour: string | null
	brand: string | null
	quantity: number
	unitPrice: number
	imageUrl: string | null
	href: string | null
	/** Ya calificó este producto. */
	reviewed: boolean
}

export type OrderView = {
	id: string
	number: string
	status: string
	createdAt: string
	subtotal: number
	discount: number
	shipping: number
	freeShipping: boolean
	total: number
	couponCode: string | null
	/** null = recojo en tienda (el pedido no guarda dirección). */
	deliveryDistrict: string | null
	isDelivery: boolean
	/** El cliente ya avisó que pagó. */
	paymentReported: boolean
	items: OrderItemView[]
}

export type OrdersFilter = 'todos' | 'en-curso' | 'completados' | 'cancelados'

type Props = {
	orders: OrderView[]
	filter: OrdersFilter
	spent: number
	rewards: EarnedReward[]
	whatsapp: string
	loadError: boolean
}

/* ---------- estados ---------- */

const statusLabels: Record<string, string> = {
	unpaid: 'Falta pagar',
	pending: 'Verificando pago',
	paid: 'Pago confirmado',
	processing: 'En preparación',
	shipped: 'En camino',
	delivered: 'Entregado',
	cancelled: 'Cancelado',
	refunded: 'Reembolsado',
}

const statusClasses: Record<string, string> = {
	unpaid: 'bg-rose-100 text-rose-800',
	pending: 'bg-amber-100 text-amber-800',
	paid: 'bg-sky-100 text-sky-800',
	processing: 'bg-violet-100 text-violet-800',
	shipped: 'bg-indigo-100 text-indigo-800',
	delivered: 'bg-emerald-100 text-emerald-800',
	cancelled: 'bg-rose-100 text-rose-800',
	refunded: 'bg-slate-200 text-slate-700',
}

const FILTER_STATUSES: Record<Exclude<OrdersFilter, 'todos'>, string[]> = {
	'en-curso': ['pending', 'paid', 'processing', 'shipped'],
	completados: ['delivered'],
	cancelados: ['cancelled', 'refunded'],
}

const FILTERS: Array<{ id: OrdersFilter; label: string }> = [
	{ id: 'todos', label: 'Todos' },
	{ id: 'en-curso', label: 'En curso' },
	{ id: 'completados', label: 'Entregados' },
	{ id: 'cancelados', label: 'Cancelados' },
]

export function matchesFilter(status: string, filter: OrdersFilter) {
	return filter === 'todos' || FILTER_STATUSES[filter].includes(status)
}

/* ---------- seguimiento del pedido ---------- */

function OrderProgress({ id, status, isDelivery, unpaid }: { id: string; status: string; isDelivery: boolean; unpaid: boolean }) {
	if (status === 'cancelled' || status === 'refunded') {
		return (
			<p className="mt-5 flex items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-800">
				<XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
				{status === 'refunded'
					? 'Este pedido fue reembolsado.'
					: 'Este pedido fue cancelado. Si tienes dudas, escríbenos.'}
			</p>
		)
	}
	const steps = [
		'Pedido recibido',
		'Pago confirmado',
		'En preparación',
		isDelivery ? 'En camino' : 'Listo para recoger',
		'Entregado',
	]
	const reached = { pending: 0, paid: 1, processing: 2, shipped: 3, delivered: 4 }[status] ?? 0
	return (
		<div className="mt-5">
			<ol className="grid grid-cols-5" aria-label="Seguimiento del pedido">
				{steps.map((label, i) => {
					const done = i <= reached
					const current = i === reached
					return (
						<li key={label} className="relative flex flex-col items-center text-center" aria-current={current ? 'step' : undefined}>
							{i > 0 ? (
								<span
									aria-hidden="true"
									className={`absolute right-1/2 top-3 h-0.5 w-full -translate-y-1/2 ${i <= reached ? 'bg-[#1f2a9b]' : 'bg-indigo-100'}`}
								/>
							) : null}
							<span
								className={`relative z-10 grid h-6 w-6 place-items-center rounded-full border-2 ${
									done ? 'border-[#1f2a9b] bg-[#1f2a9b] text-white' : 'border-indigo-100 bg-white text-transparent'
								} ${current && status !== 'delivered' ? 'ring-4 ring-[#1f2a9b]/15' : ''}`}
							>
								<Check className="h-3.5 w-3.5" aria-hidden="true" />
							</span>
							<span
								className={`mt-1.5 px-0.5 text-[0.6rem] font-bold leading-tight sm:text-[0.7rem] ${
									done ? 'text-slate-800' : 'text-slate-400'
								}`}
							>
								{label}
								<span className="sr-only">{done ? ' (completado)' : ' (pendiente)'}</span>
							</span>
						</li>
					)
				})}
			</ol>
			{unpaid ? (
				<div className="mt-4 flex flex-col gap-3 rounded-xl bg-[#f1efff] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
					<p className="text-sm font-semibold text-[#0e0c33]">Falta tu pago. Lo guardamos por 2 horas desde que lo generaste.</p>
					<Link href={`/pedido/${id}`} className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl bg-[#2b1f97] px-5 font-bold text-white! transition hover:bg-[#0e0c33]">Pagar con Yape</Link>
				</div>
			) : status === 'pending' ? (
				<p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-xs font-semibold text-amber-900">
					Estamos verificando tu pago con Yape. Te avisaremos cuando se confirme.
				</p>
			) : null}
		</div>
	)
}

/* ---------- tarjeta de pedido ---------- */

function OrderCard({ order, whatsapp }: { order: OrderView; whatsapp: string }) {
	const unpaid = order.status === 'pending' && !order.paymentReported
	const badge = unpaid ? 'unpaid' : order.status
	const units = order.items.reduce((sum, item) => sum + item.quantity, 0)
	const helpHref = `https://wa.me/${whatsapp}?text=${encodeURIComponent(
		`Hola Sobrao, tengo una consulta sobre mi pedido ${order.number}.`
	)}`
	return (
		<article className="rounded-[1.5rem] border border-indigo-100 bg-white p-5 shadow-[0_14px_35px_rgba(31,42,155,0.08)] sm:p-6">
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div>
					<h2 className="text-base font-black text-slate-900 sm:text-lg">Pedido {order.number}</h2>
					<p className="mt-0.5 text-xs font-medium text-slate-500">
						{formatDateTimeLima(order.createdAt)} · {units} {units === 1 ? 'producto' : 'productos'}
					</p>
				</div>
				<span
					className={`inline-flex rounded-full px-3 py-1 text-[0.68rem] font-black uppercase tracking-[0.08em] ${
						statusClasses[badge] ?? statusClasses.pending
					}`}
				>
					{statusLabels[badge] ?? 'Verificando pago'}
				</span>
			</header>

			<OrderProgress id={order.id} status={order.status} isDelivery={order.isDelivery} unpaid={unpaid} />

			{order.items.length ? (
				<ul className="mt-5 divide-y divide-indigo-50 border-t border-indigo-50">
					{order.items.map((item) => {
						const name = item.href ? (
							<Link href={item.href} className="transition hover:text-[#1f2a9b]">
								{item.name}
							</Link>
						) : (
							item.name
						)
						return (
							<li key={item.key} className="flex items-center gap-3 py-3">
								{item.imageUrl ? (
									// eslint-disable-next-line @next/next/no-img-element -- imágenes del storage sin dominio configurado
									<img src={item.imageUrl} alt="" className="h-14 w-14 shrink-0 rounded-xl bg-indigo-50 object-contain p-1" />
								) : (
									<span className="h-14 w-14 shrink-0 rounded-xl bg-indigo-50" aria-hidden="true" />
								)}
								<div className="min-w-0 flex-1">
									<p className="text-sm font-bold leading-snug text-slate-900">{name}</p>
									<p className="mt-0.5 text-xs text-slate-500">
										{[item.flavour, item.brand].filter(Boolean).join(' · ') || '—'}
									</p>
									{order.status === 'delivered' && item.href ? (
										<Link
											href={`${item.href}#opiniones`}
											className="mt-1 inline-flex min-h-8 items-center gap-1.5 text-xs font-bold text-[#1f2a9b] underline-offset-4 hover:underline"
										>
											<Star className="h-3.5 w-3.5" fill={item.reviewed ? 'currentColor' : 'none'} aria-hidden="true" />
											{item.reviewed ? 'Ver mi reseña' : 'Calificar'}
										</Link>
									) : null}
								</div>
								<div className="shrink-0 text-right">
									<p className="text-sm font-black text-slate-900">{formatPEN(item.unitPrice * item.quantity)}</p>
									<p className="text-[0.7rem] font-semibold text-slate-500">
										{item.quantity} × {formatPEN(item.unitPrice)}
									</p>
								</div>
							</li>
						)
					})}
				</ul>
			) : null}

			<div className="mt-4 grid gap-4 border-t border-indigo-50 pt-4 sm:grid-cols-2 sm:items-end">
				<div className="space-y-3">
					<p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
						{order.isDelivery ? (
							<>
								<Truck className="h-4 w-4 shrink-0 text-[#1f2a9b]" aria-hidden="true" />
								Delivery{order.deliveryDistrict ? ` a ${order.deliveryDistrict}` : ''}
							</>
						) : (
							<>
								<Store className="h-4 w-4 shrink-0 text-[#1f2a9b]" aria-hidden="true" />
								Recojo en tienda
							</>
						)}
					</p>
					<a
						href={helpHref}
						target="_blank"
						rel="noreferrer"
						className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 px-3.5 py-2 text-xs font-black uppercase tracking-[0.08em] text-[#1f2a9b] transition hover:border-[#1f2a9b] hover:bg-indigo-50"
					>
						<CircleHelp className="h-4 w-4" aria-hidden="true" />
						Ayuda con este pedido
					</a>
				</div>
				<dl className="space-y-1 rounded-xl bg-[#f7f6ff] p-4 text-sm">
					<div className="flex justify-between gap-4 text-slate-600">
						<dt>Subtotal</dt>
						<dd className="font-semibold">{formatPEN(order.subtotal)}</dd>
					</div>
					{order.discount > 0 ? (
						<div className="flex justify-between gap-4 text-emerald-700">
							<dt className="flex items-center gap-1.5">
								<Ticket className="h-3.5 w-3.5" aria-hidden="true" />
								Descuento{order.couponCode ? ` (${order.couponCode})` : ''}
							</dt>
							<dd className="font-semibold">−{formatPEN(order.discount)}</dd>
						</div>
					) : null}
					{order.isDelivery ? (
						<div className="flex justify-between gap-4 text-slate-600">
							<dt className="flex items-center gap-1.5">
								<MapPin className="h-3.5 w-3.5" aria-hidden="true" />
								Envío
							</dt>
							<dd className="font-semibold">{order.freeShipping ? 'Gratis' : order.shipping > 0 ? formatPEN(order.shipping) : 'Se paga aparte'}</dd>
						</div>
					) : null}
					<div className="flex justify-between gap-4 border-t border-indigo-100 pt-2 text-base font-black text-[#1f2a9b]">
						<dt>Total</dt>
						<dd>{formatPEN(order.total)}</dd>
					</div>
				</dl>
			</div>
		</article>
	)
}

/* ---------- página ---------- */

export default function OrdersView({ orders, filter, spent, rewards, whatsapp, loadError }: Props) {
	const counts = Object.fromEntries(
		FILTERS.map((f) => [f.id, orders.filter((o) => matchesFilter(o.status, f.id)).length])
	) as Record<OrdersFilter, number>
	const visible = orders.filter((o) => matchesFilter(o.status, filter))

	return (
		<>
			<div className="mb-6">
				<p className="text-xs font-black uppercase tracking-[0.25em] text-[#ff4f79]">Mi cuenta</p>
				<h1 className="mt-2 text-3xl font-black uppercase tracking-[0.02em] text-[#1f2a9b] sm:text-5xl">Mis compras</h1>
				<p className="mt-2 text-sm font-medium text-slate-600">Sigue el estado de tus pedidos y revisa su detalle.</p>
			</div>
			<div className="mb-7 sm:mb-9">
				<ProgresoCompras spent={spent} />
				<MisPremios rewards={rewards} whatsapp={whatsapp} />
			</div>

			{loadError ? (
				<p role="alert" className="rounded-xl bg-rose-50 p-5 text-sm font-semibold text-rose-800">
					No pudimos cargar tus compras. Inténtalo nuevamente más tarde.
				</p>
			) : orders.length ? (
				<>
					<nav aria-label="Filtrar pedidos" className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-1">
						{FILTERS.map((f) => {
							const active = f.id === filter
							return (
								<Link
									key={f.id}
									href={f.id === 'todos' ? '/mis-compras' : `/mis-compras?estado=${f.id}`}
									scroll={false}
									aria-current={active ? 'page' : undefined}
									className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-xs font-black uppercase tracking-[0.08em] transition ${
										active
											? 'bg-[#1f2a9b] text-white shadow-[0_8px_18px_rgba(31,42,155,0.25)]'
											: 'border border-indigo-100 bg-white text-slate-600 hover:border-[#1f2a9b] hover:text-[#1f2a9b]'
									}`}
								>
									{f.label}
									<span className={`rounded-full px-1.5 text-[0.65rem] ${active ? 'bg-white/20' : 'bg-indigo-50'}`}>
										{counts[f.id]}
									</span>
								</Link>
							)
						})}
					</nav>
					{visible.length ? (
						<div className="space-y-4">
							{visible.map((order) => (
								<OrderCard key={order.id} order={order} whatsapp={whatsapp} />
							))}
						</div>
					) : (
						<p className="rounded-[1.5rem] border border-dashed border-indigo-200 bg-white/70 p-8 text-center text-sm font-semibold text-slate-600">
							No tienes pedidos en esta categoría.
						</p>
					)}
				</>
			) : (
				<div className="grid min-h-64 place-items-center rounded-[1.5rem] border border-dashed border-indigo-200 bg-white/70 p-8 text-center">
					<div>
						<PackageOpen className="mx-auto h-10 w-10 text-[#1f2a9b]" aria-hidden="true" />
						<h2 className="mt-4 text-xl font-black text-slate-900">Aún no tienes compras registradas</h2>
						<p className="mt-2 text-sm text-slate-600">Cuando hagas una compra con tu cuenta, aparecerá aquí.</p>
						<Link
							href="/tienda"
							className="mt-5 inline-flex rounded-xl bg-[#1f2a9b] px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-white transition hover:bg-[#2b1f97]"
						>
							Ir a la tienda
						</Link>
					</div>
				</div>
			)}
		</>
	)
}
