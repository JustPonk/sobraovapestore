import Image from 'next/image'

import type { CartPayload } from '@/app/actions'
import { formatPEN } from '@/utils/format'
import { SHIPPING_LIMA, SHIPPING_PROVINCE } from '@/utils/shipping'

type Line = CartPayload['lines'][number]

const flavour = (line: Line) => (line.variant?.attributes ?? []).map(({ value }) => value).join(' / ')
const nameOf = (line: Line) => line.product?.name ?? 'Producto'

function imageOf(path: string | null | undefined) {
	if (!path) return '/itemhero.png'
	if (/^(https?:)?\//i.test(path)) return path
	const base = process.env.NEXT_PUBLIC_SUPABASE_URL
	return base ? `${base}/storage/v1/object/public/${path}` : '/itemhero.png'
}

/** Junta las líneas de un combo: se compran como una sola unidad. */
function groupLines(lines: Line[]) {
	const groups = new Map<string, Line[]>()
	for (const line of lines) {
		const key = line.combo_id ? `combo-${line.combo_instance_id ?? line.combo_id}` : line.id
		groups.set(key, [...(groups.get(key) ?? []), line])
	}
	return [...groups]
}

export default function OrderSummary({ cart, department }: { cart: CartPayload; department: string }) {
	const { totals } = cart
	const coupon = totals.applied_coupon_id && !totals.coupon_error ? totals : null
	const isFree = Boolean(totals.free_shipping || coupon?.coupon_free_shipping)
	const discount = Math.max(0, totals.discount_total - (totals.coupon_discount ?? 0))
	const shipping = isFree
		? 'Gratis'
		: department
			? `${formatPEN(department === 'Lima' ? SHIPPING_LIMA : SHIPPING_PROVINCE)}, aparte`
			: `S/ ${SHIPPING_LIMA} Lima, S/ ${SHIPPING_PROVINCE} provincias`

	return (
		<section aria-labelledby="resumen" className="rounded-3xl bg-white p-5 shadow-[0_14px_36px_rgba(31,42,155,0.1)] sm:p-6">
			<h2 id="resumen" className="text-2xl uppercase leading-none text-[#0e0c33]">Tu pedido</h2>
			<ul className="mt-4 divide-y divide-[#2b1f97]/10">
				{groupLines(cart.lines).map(([key, lines]) => {
					const [first] = lines
					const isCombo = Boolean(first.combo_id)
					return (
						<li key={key} className="flex items-start gap-3 py-3">
							<Image
								src={imageOf((isCombo ? first.combo_image : null) ?? first.variant?.primary_image)}
								alt=""
								width={56}
								height={56}
								className="h-14 w-14 shrink-0 rounded-xl bg-[#f1efff] object-contain p-1"
							/>
							<div className="min-w-0 flex-1 text-[0.95rem] leading-snug">
								<p className="font-bold text-[#0e0c33]">{isCombo ? first.combo_name ?? 'Combo' : nameOf(first)}</p>
								{lines.map((line) => (
									<p key={line.id} className="text-slate-600">
										{line.quantity} × {isCombo ? `${nameOf(line)} ` : ''}
										{flavour(line)}
									</p>
								))}
							</div>
							<p className="shrink-0 font-bold text-[#0e0c33]">{formatPEN(lines.reduce((sum, line) => sum + line.unit_price * line.quantity, 0))}</p>
						</li>
					)
				})}
			</ul>
			<dl className="mt-3 space-y-2 border-t border-[#2b1f97]/10 pt-4 text-slate-700">
				{discount > 0 ? (
					<>
						<div className="flex justify-between gap-4"><dt>Precio regular</dt><dd>{formatPEN(totals.subtotal + totals.igv_total)}</dd></div>
						<div className="flex justify-between gap-4"><dt>Descuento</dt><dd className="font-bold text-emerald-700">− {formatPEN(discount)}</dd></div>
					</>
				) : null}
				{coupon ? (
					<div className="flex justify-between gap-4">
						<dt>Cupón {coupon.applied_coupon_code}</dt>
						<dd className="font-bold text-emerald-700">{coupon.coupon_free_shipping ? 'Envío gratis' : `− ${formatPEN(coupon.coupon_discount ?? 0)}`}</dd>
					</div>
				) : null}
				<div className="flex justify-between gap-4">
					<dt>Envío</dt>
					<dd className={`text-right ${isFree ? 'font-bold text-emerald-700' : ''}`}>{shipping}</dd>
				</div>
				<div data-tour="total" className="flex items-end justify-between gap-4 border-t border-[#2b1f97]/10 pt-3 text-[#0e0c33]">
					<dt className="font-bold">Pagas por Yape</dt>
					<dd className="text-3xl font-black text-[#2b1f97]">{formatPEN(totals.total)}</dd>
				</div>
			</dl>
			{totals.coupon_error ? (
				<p className="mt-3 text-sm font-medium text-rose-700">
					Cupón {totals.applied_coupon_code ?? ''}: {totals.coupon_error} Quítalo desde el carrito.
				</p>
			) : null}
			{isFree ? null : <p className="mt-3 text-sm leading-snug text-slate-600">El envío es con Shalom, se paga aparte y lo coordinamos contigo.</p>}
		</section>
	)
}
