const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')

export function GET() {
	const body = `# Sobrao Vape Store

> Tienda online peruana de vapes, pods, recargables, accesorios y promociones. Venta exclusiva para mayores de 18 años.

## Páginas principales
- [Inicio](${siteUrl}/): presentación de Sobrao Vape Store y promociones.
- [Tienda](${siteUrl}/tienda): catálogo público con precios y disponibilidad.
- [Tips Sobrao](${siteUrl}/tips-sobrao): artículos y guías informativas.
- [Nosotros](${siteUrl}/nosotros): identidad de la empresa.
- [Contacto](${siteUrl}/contacto): canales oficiales de atención.

## Información legal
- [Términos y condiciones](${siteUrl}/terminos-y-condiciones)
- [Política de privacidad](${siteUrl}/politica-de-privacidad)

## Para agentes
- [Catálogo público JSON](${siteUrl}/api/agent/catalog): endpoint de solo lectura. Admite el parámetro opcional \`q\`.
- [MCP Server Card](${siteUrl}/.well-known/mcp/server-card.json)

No hay acceso público a cuentas, pedidos, carritos, pagos ni administración.
`

	return new Response(body, {
		headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600, s-maxage=86400' },
	})
}
