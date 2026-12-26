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
	// Solo rota por sabores que se pueden comprar; si no queda ninguno, muestra todos.
	const pinned = allVariants.find((v) => v.id === variantId)
	const variants = pinned ? [pinned] : inStock.length ? inStock : allVariants
	const safeActiveIdx = Math.max(0, Math.min(activeIdx, Math.max(0, variants.length - 1)))
	const activeVariant: StoreVariantSummary | null = variants[safeActiveIdx] ?? product.variant

	const isOutOfStock = pinned ? pinned.stockAvailable <= 0 : !inStock.length

	const { src: imageSrc, alt: imageAlt } = getVariantFallbackImage(activeVariant, product.imageSrc)
	const displayPrice = activeVariant?.displayPrice ?? product.variant?.displayPrice ?? 0
	const previousPrice = product.compareAtPrice && product.compareAtPrice > displayPrice ? product.compareAtPrice : null

	function startRotation() {
		setIsHovered(true)
		if (variants.length <= 1) return
		if (rotateTimerRef.current != null) return
		rotateTimerRef.current = window.setInterval(() => {
			setActiveIdx((i) => (i + 1) % variants.length)
		}, HOVER_ROTATE_MS)
	}

	function stopRotation() {
		if (rotateTimerRef.current != null) {
			window.clearInterval(rotateTimerRef.current)
			rotateTimerRef.current = null
		}
		setActiveIdx(0)
		setIsHovered(false)
	}

	useEffect(() => {
		return () => stopRotation()
	}, [])

	const handleAddToCart = () => {
		const variantToAdd = activeVariant ?? product.variant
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
		const variantToAdd = activeVariant ?? product.variant
		if (!variantToAdd) return
		handleAddToCart()
		router.push(`/carrito?buyNow=${variantToAdd.id}`)
	}

	if (!allVariants.length) return null

	// Al pasar el mouse la foto cambia de sabor: el texto dice cuál se está viendo.
	const note = variants.length > 1 && !isHovered ? `${variants.length} ${isMerch(product) ? 'tallas' : 'sabores'}` : (activeVariant?.name ?? null)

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
		/>
	)
}
