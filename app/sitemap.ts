import type { MetadataRoute } from 'next'
import { getStoreCombos, getStoreProducts } from '@/app/locale/store/data'
import { getPublishedTips } from '@/app/locale/tips/data'
import { isPlaceholder } from '@/utils/seo'

// Sin esto queda fijo desde la publicación y no lista productos ni artículos nuevos.
export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
	const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')
	const now = new Date()
	const staticRoutes: MetadataRoute.Sitemap = [
		{ url: siteUrl, lastModified: now, changeFrequency: 'daily', priority: 1 },
		{ url: `${siteUrl}/tienda`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
		{ url: `${siteUrl}/merchandising`, lastModified: now, changeFrequency: 'weekly', priority: 0.7 },
		{ url: `${siteUrl}/nosotros`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
		{ url: `${siteUrl}/contacto`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
		{ url: `${siteUrl}/libro-de-reclamaciones`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
		{ url: `${siteUrl}/terminos-y-condiciones`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
		{ url: `${siteUrl}/politica-de-privacidad`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
	]

	try {
		const [products, combos, allTips] = await Promise.all([
			getStoreProducts(),
			getStoreCombos(),
			getPublishedTips().catch(() => []),
		])
		const tips = allTips.filter((tip) => !isPlaceholder(tip.title, tip.excerpt))
		return [
			...staticRoutes,
			...products.map((product) => ({
				url: `${siteUrl}/producto/${encodeURIComponent(product.slug)}`,
				lastModified: product.createdAt ? new Date(product.createdAt) : now,
				changeFrequency: 'weekly' as const,
				priority: 0.8,
			})),
			...combos.map((combo) => ({
				url: `${siteUrl}/combo/${encodeURIComponent(combo.slug)}`,
				lastModified: now,
				changeFrequency: 'weekly' as const,
				priority: 0.7,
			})),
			...(tips.length
				? [{ url: `${siteUrl}/tips-sobrao`, lastModified: now, changeFrequency: 'weekly' as const, priority: 0.5 }]
				: []),
			...tips.map((tip) => ({
				url: `${siteUrl}/tips-sobrao/${encodeURIComponent(tip.slug)}`,
				lastModified: tip.publishedAt ? new Date(tip.publishedAt) : now,
				changeFrequency: 'monthly' as const,
				priority: 0.5,
			})),
		]
	} catch {
		// El sitemap básico debe seguir disponible aunque el catálogo esté temporalmente inaccesible.
		return staticRoutes
	}
}
