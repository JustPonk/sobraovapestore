'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Package, Plus } from 'lucide-react'

import type { StoreCombo } from '../data'
import { addComboToCart } from '../cartStorage'
import PromotionBadge from './PromotionBadge'
import StoreCardActions from './StoreCardActions'

function formatPen(value: number) {
	return new Intl.NumberFormat('es-PE', {
		style: 'currency',
		currency: 'PEN',
		minimumFractionDigits: 2,
		maximumFractionDigits: 2,
	})
		.format(value)
		.replace('PEN', 'S/.')
}

interface ComboCardProps {
	combo: StoreCombo
}

export default function ComboCard({ combo }: ComboCardProps) {
	const router = useRouter()
	const [isAdded, setIsAdded] = useState(false)

	const isOutOfStock = !combo.hasStock
	const detailHref = `/combo/${encodeURIComponent(combo.slug)}`
	const discountPct =
		combo.componentTotal > 0
			? Math.round((combo.savings / combo.componentTotal) * 100)
			: 0

	/** Elige por defecto el primer sabor con stock de cada producto del combo. */
	function buildDefaultComponents() {
		return combo.components.map((component) => {
			const variant =
				component.variants.find((v) => v.stockAvailable > 0) ?? component.variants[0]
			return {
				productId: component.productId,
				variantId: variant?.id ?? '',
				productName: component.productName,
				productSlug: component.productSlug,
				sku: variant?.sku ?? '',
				displayPrice: component.displayPrice,
				quantity: component.quantity,
				imageSrc: variant?.images[0]?.src ?? component.imageSrc,
			}
		})
	}

	function handleAddToCart() {
		if (isOutOfStock) return
		addComboToCart(
			combo.id,
			combo.name,
			combo.displayPrice,
			combo.componentTotal,
			buildDefaultComponents()
		)
		setIsAdded(true)
		window.setTimeout(() => setIsAdded(false), 1400)
	}

	function handleBuyNow() {
		if (isOutOfStock) return
		handleAddToCart()
		router.push('/carrito')
	}

	return (
		<div className="relative h-full w-full">
			{combo.savings > 0 ? <PromotionBadge label={`-${discountPct}%`} /> : null}

			{/* Mismo diseño que ProductCard; lo distingue la etiqueta «Combo» sobre la imagen. */}
			<article className="group relative flex h-full w-full flex-col overflow-hidden rounded-[1.8rem] bg-gradient-to-br from-[#ece7ff]/90 to-[#d8d3ff]/90 shadow-[0_18px_34px_rgba(31,42,155,0.12)] transition">
				<div className="absolute left-3 top-3 z-20 flex flex-col items-start gap-1.5 sm:left-4 sm:top-4">
					<span className="inline-flex items-center gap-1 rounded-full bg-[#1f2a9b] px-2.5 py-1.5 text-[0.6rem] font-black uppercase tracking-[0.16em] text-white shadow-[0_10px_20px_rgba(31,42,155,0.18)] sm:px-3 sm:text-[0.65rem]">
						<Package className="h-3 w-3" aria-hidden="true" />
						Combo
					</span>
					{isOutOfStock ? (
						<span className="inline-flex rounded-full bg-white px-3 py-1.5 text-[0.65rem] font-black uppercase tracking-[0.16em] text-[#1f2a9b] shadow-[0_10px_20px_rgba(31,42,155,0.08)]">
							Sin stock
						</span>
					) : null}
				</div>

				<Link
					href={detailHref}
					className="relative flex flex-1 items-center justify-center border-b border-white/40 bg-white/55 px-4 pb-3 pt-6 backdrop-blur-[2px] transition focus:outline-none focus:ring-4 focus:ring-[#1f2a9b]/15 sm:min-h-[250px] sm:pb-6 sm:pt-8"
					aria-label={`Ver detalles de ${combo.name}`}
				>
					<Image
						src={combo.imageUrl}
						alt={combo.name}
						width={240}
						height={240}
						className="h-auto max-h-[240px] w-auto object-contain transition duration-300 ease-out group-hover:scale-[1.04]"
						sizes="(max-width: 768px) 240px, 280px"
					/>
				</Link>

				<div className="p-0 sm:p-5">
					<div className="sm:hidden">
						<div className="border-t border-white/50 bg-[#f3efff]/75">
							<Link href={detailHref} className="block px-3 pt-3 transition hover:bg-[#efeaff]">
								<h3 className="min-w-0 break-words text-base font-black uppercase leading-tight text-[#121212] [font-family:var(--font-thunder)]">
									{[combo.brandName, combo.name].filter(Boolean).join(' ')}
								</h3>
							</Link>
							<div className="mt-3 flex items-end justify-between gap-3 px-3 pb-3">
								<div className="min-w-0 text-left tabular-nums">
									{combo.savings > 0 ? (
										<span className="block text-xs font-semibold text-slate-400 line-through">
											{formatPen(combo.componentTotal)}
										</span>
									) : null}
									<span className="block text-lg font-black leading-none text-[#1f2a9b]">
										{formatPen(combo.displayPrice)}
									</span>
								</div>
								<button
									type="button"
									onClick={handleAddToCart}
									disabled={isOutOfStock}
									aria-label={`Añadir ${combo.name} al carrito`}
									className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
										isOutOfStock
											? 'cursor-not-allowed bg-slate-400 text-white/80'
											: 'bg-[#1f2a9b] text-white hover:scale-105 hover:shadow-[0_10px_18px_rgba(31,42,155,0.28)]'
									}`}
								>
									<Plus className="h-5 w-5" strokeWidth={3} />
								</button>
							</div>
						</div>
					</div>

					<div className="hidden flex-col gap-4 sm:flex">
						<Link
							href={detailHref}
							className="block rounded-[1.3rem] border border-white/50 bg-[#f3efff]/75 px-4 py-3 transition hover:bg-[#efeaff]"
						>
							<h3 className="line-clamp-2 min-h-[2.5em] text-xl font-black uppercase leading-[1.25] text-[#121212] lg:text-2xl">
								{[combo.brandName, combo.name].filter(Boolean).join(' ')}
							</h3>
							<div className="mt-2 flex items-baseline gap-2 tabular-nums">
								<span className="text-xl font-black text-[#1f2a9b] lg:text-2xl">{formatPen(combo.displayPrice)}</span>
								{combo.savings > 0 ? (
									<span className="text-sm font-semibold text-slate-400 line-through">
										{formatPen(combo.componentTotal)}
									</span>
								) : null}
								{combo.hasStock && combo.stockAvailable < 5 ? (
									<span className="ml-auto text-[0.65rem] font-black uppercase tracking-[0.1em] text-amber-600">
										Casi agotado
									</span>
								) : null}
							</div>
						</Link>

						<StoreCardActions
							productName={combo.name}
							isOutOfStock={isOutOfStock}
							isAdded={isAdded}
							onBuyNow={handleBuyNow}
							onAddToCart={handleAddToCart}
						/>
					</div>
				</div>
			</article>
		</div>
	)
}
