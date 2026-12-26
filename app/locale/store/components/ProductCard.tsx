'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { upsertCartItem } from '../cartStorage'
import type { StoreProduct, StoreVariantSummary } from '../data'
import { isMerch } from '../filters'
import StoreCard from './StoreCard'

function getVariantFallbackImage(v: StoreVariantSummary | null | undefined, fallback: string) {
	const first = v?.images?.[0]
	return { src: first?.src ?? fallback, alt: first?.alt ?? 'Producto' }
}

const HOVER_ROTATE_MS = 1200

interface ProductCardProps {
	product: StoreProduct
	/** Sabor que se muestra fijo: el que coincidió con una búsqueda. */
	variantId?: string
}

export default function ProductCard({ product, variantId }: ProductCardProps) {
	const router = useRouter()
	const [isAdded, setIsAdded] = useState(false)
	const [activeIdx, setActiveIdx] = useState(0)
	const [isHovered, setIsHovered] = useState(false)
	const rotateTimerRef = useRef<number | null>(null)

	const allVariants = product.variants?.length ? product.variants : product.variant ? [product.variant] : []
	const inStock = allVariants.filter((v) => v.stockAvailable > 0)
	const pinned = allVariants.find((v) => v.id === variantId)
	// Enseña todos los sabores, primero los que tienen stock.
	const variants = pinned ? [pinned] : [...inStock, ...allVariants.filter((v) => v.stockAvailable <= 0)]
	const safeActiveIdx = Math.max(0, Math.min(activeIdx, Math.max(0, variants.length - 1)))
	const activeVariant: StoreVariantSummary | null = variants[safeActiveIdx] ?? product.variant

	const isOutOfStock = pinned ? pinned.stockAvailable <= 0 : !inStock.length

	const { src: imageSrc, alt: imageAlt } = getVariantFallbackImage(activeVariant, product.imageSrc)
	const displayPrice = activeVariant?.displayPrice ?? product.variant?.displayPrice ?? 0
	const previousPrice = product.compareAtPrice && product.compareAtPrice > displayPrice ? product.compareAtPrice : null

	function rotate() {
		if (variants.length <= 1) return
		if (rotateTimerRef.current != null) return
		rotateTimerRef.current = window.setInterval(() => {
			setActiveIdx((i) => (i + 1) % variants.length)
		}, HOVER_ROTATE_MS)
	}

	function pauseRotation() {
		if (rotateTimerRef.current == null) return
		window.clearInterval(rotateTimerRef.current)
		rotateTimerRef.current = null
	}

	function startRotation() {
		setIsHovered(true)
		rotate()
	}

	/** Lo que se compra desde la tarjeta: el sabor a la vista o, si está agotado, el primero con stock. */
	const buyIdx = (activeVariant?.stockAvailable ?? 0) > 0 ? safeActiveIdx : 0

	// Sobre los botones se detiene en un sabor que sí se puede comprar.
	function settleOnBuyable() {
		pauseRotation()
		setActiveIdx(buyIdx)
	}

	function stopRotation() {
		pauseRotation()
		setActiveIdx(0)
		setIsHovered(false)
	}

	useEffect(() => {
		return () => window.clearInterval(rotateTimerRef.current ?? undefined)
	}, [])

	const handleAddToCart = () => {
		const variantToAdd = variants[buyIdx] ?? product.variant
		settleOnBuyable()
		if (!variantToAdd) return
		const { src: cartImg } = getVariantFallbackImage(variantToAdd, product.imageSrc)

		upsertCartItem({
			productId: product.id,
			productName: product.name,
			productSlug: product.slug,
			variantId: variantToAdd.id,
			sku: variantToAdd.sku,
			price: variantToAdd.displayPrice,
			quantity: 1,
			imageSrc: cartImg,
		})

		setIsAdded(true)
		window.setTimeout(() => setIsAdded(false), 1400)
	}

	const handleBuyNow = () => {
		const variantToAdd = variants[buyIdx] ?? product.variant
		if (!variantToAdd) return
		handleAddToCart()
		router.push(`/carrito?buyNow=${variantToAdd.id}`)
	}

	if (!allVariants.length) return null

	// Al pasar el mouse la foto cambia de sabor: el texto dice cuál se está viendo.
	const some = inStock.length > 0 && inStock.length < variants.length
	const count = `${variants.length} ${isMerch(product) ? 'tallas' : 'sabores'}${some ? `, ${inStock.length} con stock` : ''}`
	const soldOutNow = !isOutOfStock && (activeVariant?.stockAvailable ?? 0) <= 0
	const note = variants.length > 1 && !isHovered ? count : activeVariant?.name ? `${soldOutNow ? 'Agotado: ' : ''}${activeVariant.name}` : null

	return (
		<StoreCard
			href={`/producto/${encodeURIComponent(product.slug)}${pinned ? `?sabor=${pinned.id}` : ''}`}
			name={[product.brandName, product.name].filter(Boolean).join(' ')}
			imageSrc={imageSrc}
			imageAlt={imageAlt || product.name}
			note={note}
			price={displayPrice}
			previousPrice={previousPrice}
			discountLabel={product.isPromoted ? product.promotionLabel : null}
			rating={{ average: product.rating, count: product.reviewCount }}
			isOutOfStock={isOutOfStock}
			isAdded={isAdded}
			onBuyNow={handleBuyNow}
			onAddToCart={handleAddToCart}
			onHoverStart={startRotation}
			onHoverEnd={stopRotation}
			onActionsEnter={settleOnBuyable}
			onActionsLeave={() => isHovered && rotate()}
		/>
	)
}
