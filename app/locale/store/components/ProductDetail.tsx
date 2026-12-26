'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { MessageCircle, Minus, Plus, ShoppingBag, Smartphone, Star, Truck } from 'lucide-react'
import { useRef, useState } from 'react'

import RatingStars from '@/app/components/reviews/RatingStars'
import { formatPEN } from '@/utils/format'
import { descriptionBlocks, productFacts, splitFlavor } from '@/utils/productFacts'
import { FREE_SHIPPING_FROM, SHIPPING_LIMA, SHIPPING_PROVINCE } from '@/utils/shipping'

import { upsertCartItem } from '../cartStorage'
import type { StoreCombo, StoreComboComponent, StoreProduct, StoreProductImage } from '../data'
import { isMerch } from '../filters'
import BuyBar from './BuyBar'
import CompletePurchase from './CompletePurchase'

const WHATSAPP_NUMBER = '51960714471'
const FALLBACK_IMAGE: StoreProductImage = { src: '/itemhero.png', alt: '', position: 0 }
const FALLBACK_DESCRIPTION = 'Producto 100% original, con envío a Lima y a todo el Perú.'

interface ProductDetailProps {
	product: StoreProduct
	/** Combos en stock que incluyen este producto. */
	combos: StoreCombo[]
	/** Productos con los que se usa (por ejemplo, la batería de un pod). */
	partners: StoreComboComponent[]
	/** Sabor con el que se abre la ficha (llega de una búsqueda). */
	initialVariantId?: string
}

function SectionTitle({ label }: { label: string }) {
	return (
		<h2 className="flex items-center gap-2 text-2xl sm:text-3xl font-black uppercase text-[#1f2a9b]">
			<Star className="h-5 w-5 shrink-0 text-[#1f2a9b]" fill="currentColor" aria-hidden="true" />
			<span>{label}</span>
		</h2>
	)
}

export default function ProductDetail({ product, combos, partners, initialVariantId }: ProductDetailProps) {
	const router = useRouter()
	const [variantId, setVariantId] = useState(() => {
		if (product.variants.some((v) => v.id === initialVariantId)) return initialVariantId
		const inStock = product.variants.find((v) => v.stockAvailable > 0)
		const initial = (product.variant?.stockAvailable ?? 0) > 0 ? product.variant : (inStock ?? product.variant)
		return initial?.id ?? ''
	})
	const [imageIndex, setImageIndex] = useState(0)
	const [qty, setQty] = useState(1)
	const [isAdded, setIsAdded] = useState(false)
	const buyRef = useRef<HTMLDivElement>(null)

	const selected = product.variants.find((v) => v.id === variantId) ?? product.variant
	const fullName = [product.brandName, product.name].filter(Boolean).join(' ')
	const flavor = selected?.name ? splitFlavor(selected.name) : null

	// Solo fotos del sabor elegido: lo que se ve es lo que se compra.
	const images = selected?.images.length ? selected.images : [product.imageUrl ? { ...FALLBACK_IMAGE, src: product.imageUrl } : FALLBACK_IMAGE]
	const image = images[Math.min(imageIndex, images.length - 1)]

	const price = selected?.displayPrice ?? 0
	const previousPrice = product.compareAtPrice && product.compareAtPrice > price ? product.compareAtPrice : null
	const stock = Math.max(0, selected?.stockAvailable ?? 0)
	const isOutOfStock = stock <= 0
	const maxQty = Math.max(1, stock)
	const boundedQty = Math.min(qty, maxQty)
	const facts = productFacts(product.description)

	const chooseVariant = (id: string) => {
		setVariantId(id)
		setImageIndex(0)
	}

	const addToCart = () => {
		if (!selected || isOutOfStock) return
		upsertCartItem({
			productId: product.id,
			productName: product.name,
			productSlug: product.slug,
			variantId: selected.id,
			sku: selected.sku,
			price: selected.displayPrice,
			quantity: boundedQty,
			imageSrc: images[0].src,
		})
		setIsAdded(true)
		window.setTimeout(() => setIsAdded(false), 1400)
	}

	const buyNow = () => {
		if (!selected || isOutOfStock) return
		addToCart()
		router.push(`/carrito?buyNow=${selected.id}`)
	}

	const status = isOutOfStock
		? { label: 'Sin stock', dot: 'bg-rose-500', text: 'text-rose-700' }
		: stock < 5
			? { label: 'Casi agotado', dot: 'bg-amber-500', text: 'text-amber-800' }
			: { label: 'Hay stock', dot: 'bg-emerald-500', text: 'text-emerald-700' }

	return (
		<div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-12 lg:px-8">
			<div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2 lg:gap-14 xl:gap-20">
				{/* FOTO */}
				<div className="space-y-4 lg:sticky lg:top-36">
					<div className="relative mx-auto aspect-[5/4] w-full overflow-hidden rounded-[2rem] bg-[#dcd5ff] shadow-[0_18px_44px_rgba(31,42,155,0.14)] sm:aspect-square">
						<Image
							key={image.src}
							src={image.src}
							alt={[fullName, selected?.name].filter(Boolean).join(', ')}
							fill
							className="object-contain p-6 sm:p-10"
							sizes="(max-width: 1024px) 100vw, 560px"
							priority
						/>
						{previousPrice ? (
							<span className="absolute left-4 top-4 rounded-lg bg-[#ff4f79] px-3 py-1.5 text-lg font-black leading-none text-[#0e0c33]">
								-{Math.round((1 - price / previousPrice) * 100)}%
							</span>
						) : null}
					</div>
					{images.length > 1 ? (
						<div className="flex flex-wrap gap-3">
							{images.map((img, i) => (
								<button
									key={img.src}
									type="button"
									onClick={() => setImageIndex(i)}
									aria-label={`Ver foto ${i + 1}`}
									aria-pressed={img === image}
									className={`relative h-16 w-16 overflow-hidden rounded-xl bg-[#dcd5ff] ${img === image ? 'ring-2 ring-[#1f2a9b]' : ''}`}
								>
									<Image src={img.src} alt="" fill sizes="64px" className="object-contain p-1.5" />
								</button>
							))}
						</div>
					) : null}
				</div>

				{/* INFORMACIÓN */}
				<div className="space-y-7 sm:space-y-8">
					<div className="space-y-4">
						<div className="rounded-2xl bg-[#1f2a9b] px-5 py-4 text-white shadow-[0_18px_36px_rgba(31,42,155,0.32)] sm:px-8 sm:py-5">
							<h1 className="text-3xl font-black uppercase leading-none sm:text-4xl lg:text-5xl">{fullName}</h1>
						</div>

						<div className="flex flex-wrap items-center justify-between gap-x-4">
							<p className={`flex items-center gap-2 text-base font-bold ${status.text}`}>
								<span className={`h-3 w-3 rounded-full ${status.dot}`} aria-hidden="true" />
								{status.label}
							</p>
							<a href="#opiniones" className="flex min-h-11 items-center gap-2 text-sm font-bold text-[#1f2a9b]! underline-offset-4 hover:underline!">
								{product.reviewCount ? (
									<>
										<RatingStars rating={product.rating} />
										{product.rating.toFixed(1)} ({product.reviewCount})
									</>
								) : (
									'Ver opiniones'
								)}
							</a>
						</div>

						<div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 tabular-nums">
							<p className="text-5xl font-black leading-none text-[#1f2a9b] sm:text-6xl">{formatPEN(price)}</p>
							{previousPrice ? (
								<p className="text-base text-slate-600">
									<s className="text-lg">
										<span className="sr-only">Antes </span>
										{formatPEN(previousPrice)}
									</s>
									<span className="ml-3 font-bold text-emerald-700">Ahorras {formatPEN(previousPrice - price)}</span>
								</p>
							) : null}
						</div>

						{facts.length > 1 ? (
							<dl className={`grid gap-2 ${facts.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
								{facts.map((fact) => (
									<div key={fact.label} className="flex flex-col rounded-xl bg-[#ece7ff] px-3 py-2.5">
										<dt className="text-sm text-slate-600">{fact.label}</dt>
										<dd className="font-bold leading-snug text-[#1f2a9b]">{fact.value}</dd>
									</div>
								))}
							</dl>
						) : null}
					</div>

					{/* SABOR */}
					{product.variants.length > 1 ? (
						<fieldset data-tour="sabores" className="min-w-0">
							<legend className="mb-3 text-lg text-slate-700">
								{isMerch(product) ? 'Talla' : 'Sabor'}: <strong className="text-[#1f2a9b]">{flavor?.detail ?? flavor?.name}</strong>
							</legend>
							<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
								{product.variants.map((variant) => {
									const name = splitFlavor(variant.name ?? variant.sku)
									const active = variant.id === selected?.id
									const soldOut = variant.stockAvailable <= 0
									const photo = variant.images[0]?.src
									return (
										<button
											key={variant.id}
											type="button"
											onClick={() => chooseVariant(variant.id)}
											disabled={soldOut}
											aria-pressed={active}
											className={`flex min-h-16 min-w-0 items-center gap-2 rounded-xl border-2 p-1.5 pr-2 text-left transition focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ff4f79] disabled:cursor-not-allowed ${
												active ? 'border-[#1f2a9b] bg-[#ece7ff]' : 'border-slate-200 bg-white enabled:hover:border-[#1f2a9b]/40'
											}`}
										>
											{photo ? (
												<Image src={photo} alt="" width={48} height={48} className={`h-12 w-10 shrink-0 object-contain ${soldOut ? 'opacity-40 grayscale' : ''}`} />
											) : null}
											<span className="min-w-0 text-sm leading-tight">
												<span className={`block font-bold ${soldOut ? 'text-slate-500' : 'text-slate-900'}`}>{name.name}</span>
												<span className={soldOut ? 'font-bold text-rose-700' : 'text-slate-600'}>{soldOut ? 'Agotado' : name.detail}</span>
											</span>
										</button>
									)
								})}
							</div>
						</fieldset>
					) : flavor ? (
						<p className="text-lg text-slate-700">
							Presentación: <strong className="text-[#1f2a9b]">{flavor.detail ?? flavor.name}</strong>
						</p>
					) : null}

					{/* COMPRA */}
					<div ref={buyRef} data-tour="comprar" className="space-y-3">
						<div className="flex items-stretch overflow-hidden rounded-2xl border border-[#1f2a9b]/20 bg-white">
							<button
								type="button"
								onClick={addToCart}
								disabled={isOutOfStock}
								className="inline-flex min-h-14 flex-1 items-center justify-center gap-2 px-4 text-base font-bold! text-[#1f2a9b]! transition enabled:hover:bg-[#f5f2ff] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500!"
							>
								<ShoppingBag className="h-5 w-5" aria-hidden="true" />
								{isAdded ? 'Añadido' : 'Agregar al carrito'}
							</button>
							<div className="flex items-center bg-[#ece7ff] text-[#1f2a9b]">
								<button type="button" aria-label="Disminuir cantidad" onClick={() => setQty(Math.max(1, boundedQty - 1))} disabled={boundedQty <= 1} className="grid h-full w-11 place-items-center hover:bg-[#ddd3ff] disabled:text-slate-400">
									<Minus className="h-5 w-5" aria-hidden="true" />
								</button>
								<span className="w-8 text-center text-xl font-black tabular-nums" aria-live="polite">{boundedQty}</span>
								<button type="button" aria-label="Aumentar cantidad" onClick={() => setQty(Math.min(maxQty, boundedQty + 1))} disabled={isOutOfStock || boundedQty >= maxQty} className="grid h-full w-11 place-items-center hover:bg-[#ddd3ff] disabled:text-slate-400">
									<Plus className="h-5 w-5" aria-hidden="true" />
								</button>
							</div>
						</div>
						<button
							type="button"
							onClick={buyNow}
							disabled={isOutOfStock}
							className="min-h-14 w-full rounded-2xl bg-[#1f2a9b] px-6 text-lg font-bold! text-white! transition enabled:hover:bg-[#2b1f97] disabled:cursor-not-allowed disabled:bg-slate-400"
						>
							{isOutOfStock ? 'Sin stock' : 'Comprar ahora'}
						</button>
					</div>

					{combos.length || partners.length ? (
						<div className="space-y-4">
							<SectionTitle label="Completa tu compra" />
							<CompletePurchase combos={combos} partners={partners} />
						</div>
					) : null}

					{/* PAGO Y ENTREGA */}
					<div className="space-y-4">
						<SectionTitle label="Pago y entrega" />
						<ul className="space-y-4 rounded-2xl border border-[#1f2a9b]/15 bg-white px-5 py-5 leading-relaxed text-slate-700">
							<li className="flex gap-3">
								<Truck className="mt-0.5 h-6 w-6 shrink-0 text-[#1f2a9b]" aria-hidden="true" />
								<span>
									<strong className="block text-slate-900">Envío gratis desde S/ {FREE_SHIPPING_FROM}</strong>
									Por debajo de ese monto cuesta S/ {SHIPPING_LIMA} en Lima y S/ {SHIPPING_PROVINCE} a provincias, con Shalom.
								</span>
							</li>
							<li className="flex gap-3">
								<Smartphone className="mt-0.5 h-6 w-6 shrink-0 text-[#1f2a9b]" aria-hidden="true" />
								<span>
									<strong className="block text-slate-900">Pagas con Yape</strong>
									Al terminar tu pedido verás el código QR y el monto exacto.
								</span>
							</li>
							<li className="flex gap-3">
								<MessageCircle className="mt-0.5 h-6 w-6 shrink-0 text-[#1f2a9b]" aria-hidden="true" />
								<span>
									<strong className="block text-slate-900">¿Tienes dudas?</strong>
									<a
										href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`Hola Sobrao, tengo una consulta sobre ${fullName}.`)}`}
										target="_blank"
										rel="noreferrer"
										className="inline-flex min-h-11 items-center font-bold text-[#1f2a9b]! underline! underline-offset-4"
									>
										Escríbenos por WhatsApp
									</a>
								</span>
							</li>
						</ul>
					</div>

					{/* SOBRE EL PRODUCTO */}
					<div className="space-y-4">
						<SectionTitle label="Sobre el producto" />
						<div className="space-y-4 leading-relaxed text-slate-700">
							{descriptionBlocks(product.description?.trim() || FALLBACK_DESCRIPTION).map((block, i) =>
								block.type === 'list' ? (
									<ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-[#1f2a9b]">
										{block.items.map((item) => <li key={item}>{item}</li>)}
									</ul>
								) : (
									<p key={i} className={block.type === 'note' ? 'rounded-xl bg-amber-100 px-4 py-3 font-bold text-amber-950' : ''}>{block.text}</p>
								)
							)}
						</div>
					</div>
				</div>
			</div>

			<BuyBar
				watch={buyRef}
				flavor={flavor ? (flavor.detail ?? flavor.name) : null}
				price={price}
				isAdded={isAdded}
				isOutOfStock={isOutOfStock}
				onAddToCart={addToCart}
			/>
		</div>
	)
}
