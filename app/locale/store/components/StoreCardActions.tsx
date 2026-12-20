'use client'

import { Check, ShoppingCart } from 'lucide-react'

interface StoreCardActionsProps {
	productName: string
	isOutOfStock: boolean
	isAdded: boolean
	onBuyNow: () => void
	onAddToCart: () => void
}

/**
 * Botones de las tarjetas del grid en escritorio: «Comprar ahora» a lo ancho y
 * al lado un botón redondo de carrito (muestra ✓ al añadir).
 */
export default function StoreCardActions({
	productName,
	isOutOfStock,
	isAdded,
	onBuyNow,
	onAddToCart,
}: StoreCardActionsProps) {
	return (
		<div className="flex items-center gap-2 px-1 pb-1">
			<button
				type="button"
				onClick={onBuyNow}
				disabled={isOutOfStock}
				className={`inline-flex h-12 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-full px-3 text-xs font-black uppercase tracking-[0.06em] transition lg:tracking-[0.1em] ${
					isOutOfStock
						? 'cursor-not-allowed bg-slate-400 text-white/80'
						: 'bg-[#1f2a9b] text-white hover:-translate-y-0.5 hover:shadow-[0_16px_28px_rgba(31,42,155,0.28)]'
				}`}
			>
				{isOutOfStock ? 'Sin stock' : 'Comprar ahora'}
			</button>

			<button
				type="button"
				onClick={onAddToCart}
				disabled={isOutOfStock}
				aria-label={isAdded ? `${productName} añadido al carrito` : `Añadir ${productName} al carrito`}
				title={isAdded ? 'Añadido' : 'Añadir al carrito'}
				className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 transition ${
					isOutOfStock
						? 'cursor-not-allowed border-slate-300 bg-white/70 text-slate-400'
						: isAdded
							? 'border-[#1f2a9b] bg-[#1f2a9b] text-white'
							: 'border-[#1f2a9b] bg-white/70 text-[#1f2a9b] hover:-translate-y-0.5 hover:bg-white'
				}`}
			>
				{isAdded ? (
					<Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
				) : (
					<ShoppingCart className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
				)}
			</button>
		</div>
	)
}
