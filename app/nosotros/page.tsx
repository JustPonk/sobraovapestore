import type { Metadata } from 'next'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import AboutStory from '@/app/locale/about/AboutStory'
import type { StoryProduct } from '@/app/locale/about/storefront'
import { FEATURED_BRAND } from '@/app/locale/about/story'
import { getStoreProducts } from '@/app/locale/store/data'
import { pageMetadata } from '@/utils/seo'

export const metadata: Metadata = pageMetadata({
	title: 'Nosotros: Sobrao por dentro',
	description:
		'Dos socios, una marca peruana y una tienda de vapes programada en casa. Conoce Sobrao Vape Store por dentro, sin vueltas. Solo mayores de 18 años.',
	path: '/nosotros',
})

// Los sabores que se ven dentro de la pantalla del equipo se renuevan cada hora.
export const revalidate = 3600

/** Todos los sabores del catálogo, tengan stock o no, alternando productos. */
async function storyProducts(): Promise<StoryProduct[]> {
	try {
		const lists = (await getStoreProducts()).map((product) =>
			product.variants
				.filter((variant) => variant.images[0]?.src)
				.map((variant) => ({
					name: product.name,
					image: variant.images[0].src,
					featured: product.brandSlug === FEATURED_BRAND,
				}))
		)
		const longest = Math.max(0, ...lists.map((list) => list.length))
		return Array.from({ length: longest }, (_, i) => lists.flatMap((list) => list[i] ?? [])).flat()
	} catch (error) {
		// Sin catálogo la historia se cuenta igual, solo que sin tarjetas.
		console.error('[nosotros] productos', error)
		return []
	}
}

export default async function NosotrosPage() {
	const products = await storyProducts()
	return (
		<div className="min-h-screen bg-[#0a0826]">
			<div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div>
			<main><AboutStory products={products} /></main>
			<div className="snap-start"><Footer /></div>
		</div>
	)
}
