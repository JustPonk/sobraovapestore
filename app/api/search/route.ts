import { NextResponse } from 'next/server'

import { getStoreProducts } from '@/app/locale/store/data'
import { matchedVariant, productSearchDoc } from '@/app/locale/store/searchDoc'
import { searchCatalog, searchPages, type SearchHit } from '@/utils/smartSearch'

export const dynamic = 'force-dynamic'

const MAX_QUERY_LENGTH = 80

type Product = Awaited<ReturnType<typeof getStoreProducts>>[number]

function toSuggestion({ item: product, flavor }: SearchHit<Product>) {
	const variant = matchedVariant(product, flavor)
	return {
		id: product.id,
		name: product.name,
		slug: product.slug,
		imageSrc: variant?.images[0]?.src ?? product.imageSrc,
		price: variant?.displayPrice ?? product.variant?.displayPrice ?? 0,
		flavor: variant?.name ?? null,
		variantId: variant?.id ?? null,
		inStock: variant ? variant.stockAvailable > 0 : product.variants.some((v) => v.stockAvailable > 0),
	}
}

export async function GET(request: Request) {
	const { searchParams } = new URL(request.url)
	const query = (searchParams.get('q') ?? '').trim().slice(0, MAX_QUERY_LENGTH)
	const rawLimit = Number(searchParams.get('limit') ?? '3')
	const limit = Number.isFinite(rawLimit) ? Math.min(9, Math.max(1, Math.trunc(rawLimit))) : 3
	const pages = query ? searchPages(query) : []

	let products: Product[]
	try {
		products = await getStoreProducts()
	} catch (error) {
		console.error('[api/search] no se pudo cargar el catálogo:', error)
		return NextResponse.json({ items: [], pages })
	}

	// Sin término → sugerencias por defecto (productos con stock primero).
	const hits = query
		? searchCatalog(products, query, productSearchDoc)
		: [...products]
				.sort((left, right) => Number(right.hasStock) - Number(left.hasStock) || left.name.localeCompare(right.name))
				.map((item) => ({ item, flavor: null }))

	return NextResponse.json({ items: hits.slice(0, limit).map(toSuggestion), pages })
}
