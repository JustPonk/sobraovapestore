'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'

import type { StoreCombo } from '../data'
import { addComboToCart } from '../cartStorage'
import StoreCard from './StoreCard'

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
		<StoreCard
			href={detailHref}
			name={[combo.brandName, combo.name].filter(Boolean).join(' ')}
			imageSrc={combo.imageUrl}
			imageAlt={combo.name}
			note={combo.components.some((component) => component.variants.length > 1) ? 'Elige tu sabor' : null}
			price={combo.displayPrice}
			previousPrice={combo.savings > 0 ? combo.componentTotal : null}
			discountLabel={combo.savings > 0 ? `-${discountPct}%` : null}
			isCombo
			isLowStock={combo.hasStock && combo.stockAvailable < 5}
			isOutOfStock={isOutOfStock}
			isAdded={isAdded}
			onBuyNow={handleBuyNow}
			onAddToCart={handleAddToCart}
		/>
	)
}
