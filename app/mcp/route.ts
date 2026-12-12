import { searchPublicCatalog } from '@/utils/publicCatalog'

export const dynamic = 'force-dynamic'

type JsonRpcId = string | number | null
type JsonRpcRequest = { id?: JsonRpcId; method?: unknown; params?: unknown }

const headers = {
	'Content-Type': 'application/json; charset=utf-8',
	'Cache-Control': 'no-store',
	'Access-Control-Allow-Origin': '*',
	'Access-Control-Allow-Methods': 'POST, OPTIONS',
	'Access-Control-Allow-Headers': 'Content-Type, MCP-Protocol-Version',
}

const tools = [
	{
		name: 'search_sobrao_catalog',
		description: 'Busca productos públicos de Sobrao Vape Store. Solo devuelve información pública del catálogo.',
		inputSchema: {
			type: 'object',
			properties: { query: { type: 'string', maxLength: 80 } },
			additionalProperties: false,
		},
	},
]

function rpc(id: JsonRpcId, result: unknown) {
	return Response.json({ jsonrpc: '2.0', id, result }, { headers })
}

function rpcError(id: JsonRpcId, code: number, message: string) {
	return Response.json({ jsonrpc: '2.0', id, error: { code, message } }, { status: 400, headers })
}

function readQuery(params: unknown) {
	if (!params || typeof params !== 'object' || Array.isArray(params)) return ''
	const argumentsValue = (params as Record<string, unknown>).arguments
	if (!argumentsValue || typeof argumentsValue !== 'object' || Array.isArray(argumentsValue)) return ''
	const query = (argumentsValue as Record<string, unknown>).query
	return typeof query === 'string' ? query : ''
}

export async function OPTIONS() {
	return new Response(null, { status: 204, headers })
}

export async function POST(request: Request) {
	let body: JsonRpcRequest
	try {
		body = (await request.json()) as JsonRpcRequest
	} catch {
		return rpcError(null, -32700, 'JSON inválido.')
	}

	const id = body.id ?? null
	if (body.method === 'initialize') {
		return rpc(id, {
			protocolVersion: '2025-06-18',
			capabilities: { tools: { listChanged: false } },
			serverInfo: { name: 'sobrao-public-catalog', title: 'Sobrao Vape Store Public Catalog', version: '1.0.0' },
			instructions: 'Solo se ofrece búsqueda pública y de solo lectura. No hay acceso a usuarios, pedidos, carritos ni administración.',
		})
	}

	if (body.method === 'notifications/initialized') return new Response(null, { status: 202, headers })
	if (body.method === 'tools/list') return rpc(id, { tools })

	if (body.method === 'tools/call') {
		const params = body.params as Record<string, unknown> | null
		if (!params || params.name !== 'search_sobrao_catalog') return rpcError(id, -32602, 'Herramienta no permitida.')
		try {
			const catalog = await searchPublicCatalog(readQuery(params))
			return rpc(id, { content: [{ type: 'text', text: JSON.stringify(catalog) }], isError: false })
		} catch {
			return rpc(id, { content: [{ type: 'text', text: 'El catálogo público no está disponible ahora.' }], isError: true })
		}
	}

	return rpcError(id, -32601, 'Método no permitido.')
}
