import type { Metadata } from 'next'
import { describe, pageMetadata } from '@/utils/seo'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { getRelatedProducts, getStoreCombos, getStoreProductBySlug } from '@/app/locale/store/data'
import ProductDetail from '@/app/locale/store/components/ProductDetail'
import RelatedProducts from '@/app/locale/store/components/RelatedProducts'
import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'
import { hasPublishedTips } from '@/app/locale/tips/data'

import ProductReviews from './ProductReviews'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface ProductPageProps {
	params: Promise<{ slug: string }>
	searchParams: Promise<{ sabor?: string | string[] }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
	const { slug } = await params
	const product = await getStoreProductBySlug(slug)
	if (!product) {
		return { title: 'Producto no encontrado', robots: { index: false } }
	}
	const fullName = [product.brandName, product.name].filter(Boolean).join(' ')
	const price = product.variant?.displayPrice
	return pageMetadata({
		title: fullName,
		description: describe(product.description, productFallback(fullName, price)),
		path: `/producto/${encodeURIComponent(product.slug)}`,
		image: product.imageSrc,
	})
}

function productFallback(fullName: string, price?: number) {
	return `Compra ${fullName} original${price ? ` a S/ ${price.toFixed(2)}` : ''} en Sobrao Vape Store. Envíos a Lima y todo el Perú. Solo mayores de 18 años.`
}

export default async function ProductPage({ params, searchParams }: ProductPageProps) {
	const { slug } = await params
	const { sabor } = await searchParams
	const flavorId = typeof sabor === 'string' ? sabor : undefined
	const product = await getStoreProductBySlug(slug)

	if (!product) {
		notFound()
	}

	const [relatedProducts, allCombos, showTips] = await Promise.all([
		getRelatedProducts(product, 8),
		getStoreCombos(),
		hasPublishedTips(),
	])
	// Lo que va con este producto sale de los combos que lo incluyen.
	const ownCombos = allCombos.filter((combo) => combo.components.some((c) => c.productId === product.id))
	const combos = ownCombos.filter((combo) => combo.hasStock)
	const partners = [
		...new Map(
			ownCombos.flatMap((combo) => combo.components)
				.filter((c) => c.productId !== product.id && c.stockAvailable > 0)
				.map((c) => [c.productId, c])
		).values(),
	]
	const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')
	const fullName = [product.brandName, product.name].filter(Boolean).join(' ')
	const productUrl = `${siteUrl}/producto/${encodeURIComponent(product.slug)}`
	const productStructuredData = {
		'@context': 'https://schema.org',
		'@type': 'Product',
		name: fullName,
		description: describe(product.description, productFallback(fullName, product.variant?.displayPrice)),
		image: product.imageSrc ? [product.imageSrc] : undefined,
		sku: product.variant?.sku,
		brand: product.brandName ? { '@type': 'Brand', name: product.brandName } : undefined,
		offers: {
			'@type': 'Offer',
			url: productUrl,
			priceCurrency: 'PEN',
			price: product.variant?.displayPrice ?? 0,
			availability: product.hasStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
		},
		...(product.reviewCount > 0
			? {
				aggregateRating: {
					'@type': 'AggregateRating',
					ratingValue: product.rating.toFixed(1),
					reviewCount: product.reviewCount,
				},
			}
			: {}),
	}

	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(143,104,255,0.16),transparent_28%),linear-gradient(180deg,#f9f8ff_0%,#f5f3ff_40%,#ffffff_100%)] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]">
				<Navbar />
			</div>
			<StoreCategorySubnav showTips={showTips} />
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: JSON.stringify(productStructuredData).replace(/</g, '\\u003c') }}
			/>

			<main className="pt-36 sm:pt-32">
				<section className="w-full bg-[url('/BGContent.png')] bg-cover bg-center bg-no-repeat">
					<ProductDetail
						key={`${product.id}-${flavorId ?? ''}`}
						product={product}
						combos={combos}
						partners={partners}
						initialVariantId={flavorId}
					/>
				</section>

				<ProductReviews productId={product.id} rating={product.rating} count={product.reviewCount} />

				<RelatedProducts products={relatedProducts} />

				<section className="mx-auto flex w-full max-w-7xl items-center justify-center px-4 pb-16 sm:px-6 lg:px-8">
					<Link
						href="/tienda"
						className="text-[0.7rem] font-bold uppercase tracking-[0.22em] text-slate-500 transition hover:text-[#1f2a9b]"
					>
						← Seguir comprando en Tienda
					</Link>
				</section>
			</main>

			<Footer />
		</div>
	)
}
