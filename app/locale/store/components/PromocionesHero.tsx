'use client'

import { getImageProps } from 'next/image'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { addComboToCart, upsertCartItem } from '../cartStorage'
import type { StoreCombo, StoreProduct } from '../data'
import VitrinaPromociones, { type ProductoPromo } from './VitrinaPromociones/VitrinaPromociones'

type PromoSource =
	| { type: 'product'; data: StoreProduct }
	| { type: 'combo'; data: StoreCombo }

interface PromocionesHeroProps {
	items: PromoSource[]
}

/** Escala de alto de combos y pods frente a un desechable grande (README de la vitrina). */
const COMBO_SCALE = 0.66

/**
 * Imagen servida por el optimizador de Next (~640 px de alto en 2x), para que
 * la animación vaya fluida en celulares. La vitrina usa <img> normal porque
 * mueve las imágenes en cada fotograma.
 */
function optimizedSrc(src: string): string {
	try {
		const { props } = getImageProps({ src, alt: '', width: 320, height: 320 })
		return props.src
	} catch {
		return src
	}
}

function parsePercent(label: string | null | undefined): number {
	const match = /(\d+)/.exec(label ?? '')
	return match ? Number(match[1]) : 0
}

function productToPromo(product: StoreProduct): ProductoPromo | null {
	const variants = product.variants?.length ? product.variants : product.variant ? [product.variant] : []
	const variant = variants.find((v) => v.stockAvailable > 0) ?? variants[0] ?? null
	if (!variant) return null
	const precio = variant.displayPrice
	const precioAntes =
		product.compareAtPrice && product.compareAtPrice > precio ? product.compareAtPrice : undefined
	const descuento = precioAntes
		? Math.round((1 - precio / precioAntes) * 100)
		: parsePercent(product.promotionLabel)
	const imagen = product.imageUrl ?? variant.images[0]?.src ?? product.imageSrc
	return {
		id: `product-${product.id}`,
		nombre: [product.brandName, product.name].filter(Boolean).join(' ').toUpperCase(),
		nombreCorto: product.name.toUpperCase(),
		tipo: product.categoryName ?? undefined,
		precio,
		precioAntes,
		descuento,
		imagen: optimizedSrc(imagen),
		href: `/producto/${encodeURIComponent(product.slug)}`,
		agotado: !variants.some((v) => v.stockAvailable > 0),
	}
}

function comboToPromo(combo: StoreCombo): ProductoPromo {
	const precioAntes = combo.savings > 0 ? combo.componentTotal : undefined
	// Etiqueta: sin la palabra «combo» ni paréntesis, para que entre en una línea.
	const corto = combo.name.replace(/^\s*combo\s*/i, '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim()
	return {
		id: `combo-${combo.id}`,
		nombre: combo.name.toUpperCase(),
		nombreCorto: (corto || combo.name).toUpperCase(),
		tipo: ['Combo', combo.brandName].filter(Boolean).join(' · '),
		precio: combo.displayPrice,
		precioAntes,
		descuento: precioAntes ? Math.round((combo.savings / combo.componentTotal) * 100) : 0,
		imagen: optimizedSrc(combo.imageUrl),
		href: `/combo/${encodeURIComponent(combo.slug)}`,
		escala: COMBO_SCALE,
		agotado: !combo.hasStock,
	}
}

interface HeroBox {
	/** Cuánto subir el hero para pegarlo al subnav. */
	up: number
	/** Cuánto correrlo a la izquierda para que empiece en el borde de la página. */
	left: number
	/** Ancho visible de la página (sin la barra de scroll). */
	width: number
}

/**
 * Posición del hero a todo el ancho y pegado bajo el subnav fijo de
 * categorías. El navbar cambia de alto según el ancho de pantalla y la barra
 * de scroll ocupa espacio en escritorio, por eso se mide en vivo.
 */
function useFullBleedUnderSubnav(ref: React.RefObject<HTMLDivElement | null>) {
	const [box, setBox] = useState<HeroBox | null>(null)

	useLayoutEffect(() => {
		const el = ref.current
		if (!el) return
		const subnav = document.querySelector<HTMLElement>('nav[aria-label="Categorías de la tienda"]')
		const header = document.querySelector<HTMLElement>('header')
		const promoBar = document.querySelector<HTMLElement>('[data-promo-bar]')

		const measure = () => {
			const width = document.documentElement.clientWidth
			const rect = el.getBoundingClientRect()
			// Posición natural, sin los ajustes que ya tiene aplicados.
			const naturalTop = rect.top + window.scrollY - (parseFloat(el.style.marginTop) || 0)
			const naturalLeft = rect.left - (parseFloat(el.style.marginLeft) || 0)
			// Alto del menú con la barra de promociones abierta, aunque ahora esté cerrada o a medias.
			const promoHeight = promoBar?.firstElementChild instanceof HTMLElement ? promoBar.firstElementChild.offsetHeight : 0
			const menuBottom =
				header && subnav ? header.offsetHeight - (promoBar?.offsetHeight ?? 0) + promoHeight + subnav.offsetHeight : naturalTop
			// Se mete 1 px bajo el subnav (que está encima) para que nunca quede una
			// línea de fondo entre ambos por redondeo de subpíxeles.
			const up = Math.max(0, Math.ceil(naturalTop - menuBottom) + 1)
			// La barra de promociones se abre y se cierra por encima del hero sin mover la
			// página, igual que en Tips Sobrao. Solo se recoloca si cambia el ancho o si el
			// menú termina de compactarse al cargar (más de 2 px, para ignorar redondeos).
			setBox((prev) => (prev?.width === width && up <= prev.up + 2 ? prev : { up, left: Math.round(naturalLeft), width }))
		}

		measure()
		const ro = new ResizeObserver(measure)
		ro.observe(document.documentElement)
		if (header) ro.observe(header)
		return () => ro.disconnect()
	}, [ref])

	return box
}

/**
 * Mientras el hero está a la vista bajo el menú, marca <html data-hero-visible>
 * para que los botones flotantes (WhatsApp, Instagram, volver arriba) se oculten
 * (ver .floating-action en globals.css). Aparecen al pasar el hero.
 */
function useHideFloatingActionsWhileVisible(ref: React.RefObject<HTMLDivElement | null>) {
	useEffect(() => {
		const el = ref.current
		if (!el) return
		const root = document.documentElement
		const subnav = document.querySelector<HTMLElement>('nav[aria-label="Categorías de la tienda"]')
		// Lo que queda del hero oculto tras el navbar y el subnav fijos no cuenta.
		const topInset = subnav ? Math.round(subnav.offsetTop + subnav.offsetHeight) : 0
		const io = new IntersectionObserver(
			([entry]) => {
				if (entry.isIntersecting) root.dataset.heroVisible = ''
				else delete root.dataset.heroVisible
			},
			{ rootMargin: `-${topInset}px 0px 0px 0px` },
		)
		io.observe(el)
		return () => {
			io.disconnect()
			delete root.dataset.heroVisible
		}
	}, [ref])
}

export default function PromocionesHero({ items }: PromocionesHeroProps) {
	const router = useRouter()
	const wrapRef = useRef<HTMLDivElement>(null)
	const heroBox = useFullBleedUnderSubnav(wrapRef)
	useHideFloatingActionsWhileVisible(wrapRef)

	const { productos, sources } = useMemo(() => {
		const list: ProductoPromo[] = []
		const byId = new Map<string, PromoSource>()
		for (const item of items) {
			const promo = item.type === 'product' ? productToPromo(item.data) : comboToPromo(item.data)
			if (!promo) continue
			list.push(promo)
			byId.set(promo.id, item)
		}
		return { productos: list, sources: byId }
	}, [items])

	// La clave cambia solo si cambia la lista, para reiniciar la vitrina en ese caso.
	const vitrinaKey = useMemo(() => productos.map((p) => p.id).join('|'), [productos])

	const addToCart = useCallback(
		(promo: ProductoPromo): boolean => {
			const source = sources.get(promo.id)
			if (!source || promo.agotado) return false
			if (source.type === 'product') {
				const product = source.data
				const variants = product.variants?.length ? product.variants : product.variant ? [product.variant] : []
				const variant = variants.find((v) => v.stockAvailable > 0)
				if (!variant) return false
				upsertCartItem({
					productId: product.id,
					productName: product.name,
					productSlug: product.slug,
					variantId: variant.id,
					sku: variant.sku,
					price: variant.displayPrice,
					quantity: 1,
					imageSrc: variant.images[0]?.src ?? product.imageSrc,
				})
				return true
			}
			const combo = source.data
			// Mismo criterio que ComboCard: primer sabor con stock de cada componente.
			addComboToCart(
				combo.id,
				combo.name,
				combo.displayPrice,
				combo.componentTotal,
				combo.components.map((component) => {
					const variant = component.variants.find((v) => v.stockAvailable > 0) ?? component.variants[0]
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
			)
			return true
		},
		[sources]
	)

	const buyNow = useCallback(
		(promo: ProductoPromo) => {
			if (!addToCart(promo)) return
			const source = sources.get(promo.id)
			if (source?.type === 'product') {
				const variant = source.data.variants.find((v) => v.stockAvailable > 0)
				router.push(variant ? `/carrito?buyNow=${variant.id}` : '/carrito')
			} else {
				router.push('/carrito')
			}
		},
		[addToCart, router, sources]
	)

	if (!productos.length) return null

	return (
		// A todo el ancho: sale del margen de la tienda y se pega al subnav.
		// Hasta medir se oculta, para que no se vea el salto.
		<div
			ref={wrapRef}
			className="relative transition-opacity duration-200"
			style={
				heroBox
					? { marginTop: -heroBox.up, marginLeft: -heroBox.left, width: heroBox.width, opacity: 1 }
					: { opacity: 0 }
			}
		>
			<VitrinaPromociones
				key={vitrinaKey}
				productos={productos}
				anchoCompleto
				onAgregarAlCarrito={(p) => {
					addToCart(p)
				}}
				onComprarAhora={buyNow}
			/>
		</div>
	)
}
