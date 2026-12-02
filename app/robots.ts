import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
	const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')

	return {
		rules: {
			userAgent: '*',
			allow: '/',
			disallow: ['/carrito', '/checkout', '/iniciar-sesion', '/registro', '/api/'],
		},
		sitemap: `${siteUrl}/sitemap.xml`,
	}
}
