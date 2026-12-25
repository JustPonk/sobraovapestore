import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { getRelatedProducts, getStoreProductBySlug } from '@/app/locale/store/data'
import ProductDetail from '@/app/locale/store/components/ProductDetail'
import RelatedProducts from '@/app/locale/store/components/RelatedProducts'
import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'

import ProductReviews from './ProductReviews'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface ProductPageProps {
	params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
	const { slug } = await params
	const product = await getStoreProductBySlug(slug)
	if (!product) {
		return { title: 'Producto no encontrado | Sobrao Vape Store' }
	}
	const baseDesc = product.description?.replace(/\s+/g, ' ').trim().slice(0, 160)
	return {
		title: `${product.name} ${product.brandName ? `· ${product.brandName}` : ''} | Sobrao Vape Store`,
		description:
			baseDesc ||
			`${product.name} — ${product.categoryName ?? 'Producto'} disponible en Sobrao Vape Store. Compra con envíos a todo Lima y Perú.`,
	}
}

export default async function ProductPage({ params }: ProductPageProps) {
	const { slug } = await params
	const product = await getStoreProductBySlug(slug)

	if (!product) {
		notFound()
	}

	const relatedProducts = await getRelatedProducts(product, 8)
	const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')
	const productUrl = `${siteUrl}/producto/${encodeURIComponent(product.slug)}`
	const productStructuredData = {
		'@context': 'https://schema.org',
		'@type': 'Product',
		name: product.name,
		description: product.description ?? `${product.name} disponible en Sobrao Vape Store.`,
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
			<StoreCategorySubnav activeFilter="tienda" />
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: JSON.stringify(productStructuredData).replace(/</g, '\\u003c') }}
			/>

			<main className="pt-36 sm:pt-32">
				<section className="w-full bg-[url('/BGContent.png')] bg-cover bg-center bg-no-repeat">
					<ProductDetail product={product} />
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
