import type { Metadata } from 'next'
import { describe, pageMetadata } from '@/utils/seo'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { getStoreComboBySlug } from '@/app/locale/store/data'
import ComboDetail from '@/app/locale/store/components/ComboDetail'
import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'
import { hasPublishedTips } from '@/app/locale/tips/data'

export const dynamic = 'force-dynamic'
export const revalidate = 0

interface ComboPageProps {
	params: Promise<{ slug: string }>
}

export async function generateMetadata({ params }: ComboPageProps): Promise<Metadata> {
	const { slug } = await params
	const combo = await getStoreComboBySlug(slug)
	if (!combo) {
		return { title: 'Combo no encontrado', robots: { index: false } }
	}
	return pageMetadata({
		title: combo.name,
		description: describe(combo.description, comboFallback(combo.name, combo.displayPrice)),
		path: `/combo/${encodeURIComponent(combo.slug)}`,
		image: combo.imageUrl,
	})
}

function comboFallback(name: string, price: number) {
	return `${name}${price ? ` a S/ ${price.toFixed(2)}` : ''} en Sobrao Vape Store. Elige el sabor de cada producto, con envíos a Lima y todo el Perú.`
}

export default async function ComboPage({ params }: ComboPageProps) {
	const { slug } = await params
	const [combo, showTips] = await Promise.all([getStoreComboBySlug(slug), hasPublishedTips()])

	if (!combo) {
		notFound()
	}
	const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')
	const comboUrl = `${siteUrl}/combo/${encodeURIComponent(combo.slug)}`
	const comboStructuredData = {
		'@context': 'https://schema.org',
		'@type': 'Product',
		name: combo.name,
		description: describe(combo.description, comboFallback(combo.name, combo.displayPrice)),
		image: combo.imageUrl ? [combo.imageUrl] : undefined,
		sku: combo.sku,
		brand: combo.brandName ? { '@type': 'Brand', name: combo.brandName } : undefined,
		offers: {
			'@type': 'Offer',
			url: comboUrl,
			priceCurrency: 'PEN',
			price: combo.displayPrice,
			availability: combo.hasStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
		},
	}

	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(143,104,255,0.16),transparent_28%),linear-gradient(180deg,#f9f8ff_0%,#f5f3ff_40%,#ffffff_100%)] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]">
				<Navbar />
			</div>
			<StoreCategorySubnav showTips={showTips} />
			<script
				type="application/ld+json"
				dangerouslySetInnerHTML={{ __html: JSON.stringify(comboStructuredData).replace(/</g, '\\u003c') }}
			/>

			<main className="pt-28 sm:pt-32">
				<section className="w-full bg-[url('/BGContent.png')] bg-cover bg-center bg-no-repeat">
					<ComboDetail combo={combo} />
				</section>

				<section className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 pb-16 sm:px-6 lg:px-8">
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
