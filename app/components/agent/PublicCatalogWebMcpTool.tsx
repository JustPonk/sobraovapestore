'use client'

import { useEffect } from 'react'

type WebMcpHost = {
	registerTool: (tool: {
		name: string
		description: string
		inputSchema: Record<string, unknown>
		execute: (input: unknown, options?: { signal?: AbortSignal }) => Promise<string>
	}) => Promise<unknown> | unknown
}

declare global {
	interface Document {
		modelContext?: WebMcpHost
	}
	interface Navigator {
		modelContext?: WebMcpHost
	}
	interface Window {
		__sobraoCatalogWebMcpRegistered?: boolean
	}
}

function inputQuery(input: unknown) {
	if (!input || typeof input !== 'object' || Array.isArray(input)) return ''
	const value = (input as Record<string, unknown>).query
	return typeof value === 'string' ? value.slice(0, 80) : ''
}

export default function PublicCatalogWebMcpTool() {
	useEffect(() => {
		const modelContext = document.modelContext ?? navigator.modelContext
		if (!modelContext || window.__sobraoCatalogWebMcpRegistered) return

		window.__sobraoCatalogWebMcpRegistered = true
		void Promise.resolve(
			modelContext.registerTool({
				name: 'search_sobrao_catalog',
				description: 'Busca productos públicos de Sobrao Vape Store y devuelve nombre, precio, disponibilidad y enlace.',
				inputSchema: {
					type: 'object',
					properties: {
						query: { type: 'string', maxLength: 80, description: 'Nombre, marca o categoría a buscar.' },
					},
					additionalProperties: false,
				},
				async execute(input, options) {
					try {
						const response = await fetch(`/api/agent/catalog?q=${encodeURIComponent(inputQuery(input))}`, {
							signal: options?.signal,
							credentials: 'omit',
							headers: { Accept: 'application/json' },
						})
						if (!response.ok) return JSON.stringify({ error: 'El catálogo público no está disponible ahora.' })
						return JSON.stringify(await response.json())
					} catch {
						return JSON.stringify({ error: 'No se pudo consultar el catálogo público.' })
					}
				},
			})
		).catch(() => {
			// WebMCP es experimental; si el navegador rechaza el registro la tienda sigue operando normalmente.
			window.__sobraoCatalogWebMcpRegistered = false
		})
	}, [])

	return null
}
