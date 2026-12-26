'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Check, ShoppingCart, Star } from 'lucide-react'

import { formatPEN } from '@/utils/format'

import PromotionBadge from './PromotionBadge'

export interface StoreCardProps {
	href: string
	name: string
	imageSrc: string
	imageAlt: string
	/** Línea bajo el nombre: sabores, «Elige tu sabor»… */
	note: string | null
	price: number
	previousPrice: number | null
	discountLabel: string | null
	rating?: { average: number; count: number } | null
	isCombo?: boolean
	isLowStock?: boolean
	isOutOfStock: boolean
	isAdded: boolean
	onBuyNow: () => void
	onAddToCart: () => void
	onHoverStart?: () => void
	onHoverEnd?: () => void
	/** El puntero o el teclado llega a los botones de compra, o sale de ellos. */
	onActionsEnter?: () => void
	onActionsLeave?: () => void
}

const TAG = 'inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-bold leading-none sm:px-2 sm:text-[0.8rem]'

/** Tarjeta de la tienda para productos y combos, con el azul y los botones de la portada. */
export default function StoreCard({
	href,
	name,
	imageSrc,
	imageAlt,
	note,
	price,
	previousPrice,
	discountLabel,
	rating,
	isCombo = false,
	isLowStock = false,
	isOutOfStock,
	isAdded,
	onBuyNow,
	onAddToCart,
	onHoverStart,
	onHoverEnd,
	onActionsEnter,
	onActionsLeave,
}: StoreCardProps) {
	return (
		<div className="relative h-full w-full">
			{discountLabel ? <PromotionBadge label={discountLabel} /> : null}

			<article
				data-tour="producto"
				onMouseEnter={onHoverStart}
				onMouseLeave={onHoverEnd}
				className="group relative flex h-full w-full flex-col overflow-hidden rounded-[0.875rem] bg-[#2b1f97] text-white"
			>
				{/* Las etiquetas flotan sobre la foto: no suman altura */}
				<div className="pointer-events-none absolute left-2 top-2 z-20 flex flex-col items-start gap-1.5 sm:left-3 sm:top-3">
					{isCombo ? <span className={`${TAG} bg-[#0e0c33] text-white`}>Combo</span> : null}
					{isOutOfStock ? <span className={`${TAG} bg-white text-[#2b1f97]`}>Sin stock</span> : null}
					{rating?.count ? (
						<span className={`${TAG} bg-white tabular-nums text-[#2b1f97]`} aria-hidden="true">
							<Star className="h-3.5 w-3.5" fill="currentColor" />
							{rating.average.toFixed(1)}
							<span className="hidden font-medium text-slate-600 sm:inline">({rating.count})</span>
						</span>
					) : null}
				</div>

				<Link
					href={href}
					tabIndex={-1}
					aria-hidden="true"
					className="grid h-40 shrink-0 place-items-center bg-[radial-gradient(closest-side,#c9c2ff_0%,#8f84ee_36%,#4c3fc6_70%,#2b1f97_100%)] sm:h-[17.5rem]"
				>
					<Image
						src={imageSrc}
						alt={imageAlt}
						width={240}
						height={240}
						className={`h-auto max-h-32 w-auto max-w-[78%] object-contain transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-1.5 motion-safe:group-hover:scale-[1.04] sm:max-h-[14.5rem] ${
							isOutOfStock ? 'opacity-60' : ''
						}`}
						sizes="(max-width: 768px) 240px, 280px"
					/>
				</Link>

				<div className="flex flex-1 flex-col px-3 pb-3 pt-2.5 max-[359px]:px-2 sm:px-5 sm:pb-5 sm:pt-4">
					<h3 className="text-balance text-xl uppercase leading-none sm:text-3xl sm:tracking-[0.01em]">
						<Link
							href={href}
							className="line-clamp-3 rounded-sm outline-offset-4 focus-visible:outline-3 focus-visible:outline-[#ff4f79] sm:line-clamp-2"
						>
							{name}
							{rating?.count ? <span className="sr-only">, {rating.average.toFixed(1)} de 5 estrellas</span> : null}
						</Link>
					</h3>
					{isLowStock ? (
						<p className="mt-1 text-xs font-bold leading-normal text-[#ffd34d] sm:text-sm">Casi agotado</p>
					) : note ? (
						<p className="mt-1 truncate text-xs leading-normal text-[#d3ceff] sm:text-sm">{note}</p>
					) : null}

					<div onPointerEnter={onActionsEnter} onPointerLeave={onActionsLeave} onFocus={onActionsEnter} className="mt-auto grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-2 gap-y-3 max-[359px]:gap-x-1 pt-2 sm:pt-3.5">
						<p className="flex flex-col whitespace-nowrap tabular-nums sm:col-span-2 sm:flex-row sm:items-baseline sm:gap-2.5">
							<span className="order-2 text-[1.2rem] max-[359px]:text-base font-black leading-none tracking-[-0.02em] sm:order-1 sm:text-2xl lg:text-[1.75rem]">{formatPEN(price)}</span>
							{previousPrice ? (
								<s className="order-1 mb-0.5 text-xs leading-none text-[#bcb5f5] sm:order-2 sm:mb-0 sm:text-sm">{formatPEN(previousPrice)}</s>
							) : null}
						</p>
						<button
							type="button"
							onClick={onBuyNow}
							disabled={isOutOfStock}
							className="hidden h-12 min-w-0 whitespace-nowrap rounded-[0.625rem] bg-[#dedcff] px-1 text-xl! uppercase leading-none! text-[#2b1f97] transition [font-family:var(--font-thunder)]! xl:text-2xl! hover:bg-white hover:shadow-[0_0_22px_rgba(222,220,255,0.6)] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ff4f79] disabled:cursor-not-allowed disabled:bg-[#4a3cc4] disabled:text-[#d3ceff] disabled:shadow-none sm:block"
						>
							{isOutOfStock ? 'Sin stock' : 'Comprar ahora'}
						</button>
						<button
							type="button"
							onClick={onAddToCart}
							disabled={isOutOfStock}
							aria-label={isAdded ? `${name} añadido al carrito` : `Añadir ${name} al carrito`}
							title={isAdded ? 'Añadido' : 'Añadir al carrito'}
							className={`grid h-11 w-11 place-items-center max-[359px]:w-10 rounded-[0.625rem] transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ff4f79] disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:w-12 ${
								isAdded ? 'bg-white text-[#2b1f97]' : 'bg-[#4a3cc4] text-white enabled:hover:bg-[#5d4fd8]'
							}`}
						>
							{isAdded ? (
								<Check className="h-5 w-5" strokeWidth={3} aria-hidden="true" />
							) : (
								<ShoppingCart className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
							)}
						</button>
					</div>
				</div>
			</article>
		</div>
	)
}
