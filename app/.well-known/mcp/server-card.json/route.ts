const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')

export function GET() {
	return Response.json(
		{
			$schema: 'https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json',
			version: '1.0',
			protocolVersion: '2025-06-18',
			serverInfo: {
				name: 'sobrao-public-catalog',
				title: 'Sobrao Vape Store Public Catalog',
				version: '1.0.0',
			},
			description: 'Servidor MCP público y de solo lectura para buscar el catálogo de Sobrao Vape Store.',
			iconUrl: `${siteUrl}/LOGO_SOBRAO_BLUE.png`,
			documentationUrl: `${siteUrl}/llms.txt`,
			transport: { type: 'streamable-http', endpoint: `${siteUrl}/mcp` },
			capabilities: { tools: { listChanged: false } },
		},
		{
			headers: {
				'Cache-Control': 'public, max-age=3600, s-maxage=86400',
				'Access-Control-Allow-Origin': '*',
			},
		}
	)
}
