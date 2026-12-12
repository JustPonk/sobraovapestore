const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')

export function GET() {
	const body = `# Sobrao Vape Store

Tienda online de vapes originales en Lima, Perú. Venta exclusiva para mayores de 18 años.

Compra desechables, pods, dispositivos recargables, merchandising y promociones desde la tienda.

## Enlaces
- [Tienda y precios](${siteUrl}/tienda)
- [Promociones](${siteUrl}/tienda?filter=promociones)
- [Tips Sobrao](${siteUrl}/tips-sobrao)
- [Nosotros](${siteUrl}/nosotros)
- [Contacto](${siteUrl}/contacto)
- [Términos y condiciones](${siteUrl}/terminos-y-condiciones)
- [Política de privacidad](${siteUrl}/politica-de-privacidad)

Instagram: [@sobraostorepe](https://www.instagram.com/sobraostorepe/)
`

	return new Response(body, {
		headers: {
			'Content-Type': 'text/markdown; charset=utf-8',
			'Cache-Control': 'public, max-age=300, s-maxage=3600',
			Vary: 'Accept',
		},
	})
}
