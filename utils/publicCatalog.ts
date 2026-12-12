import { getStoreProducts } from '@/app/locale/store/data'

const MAX_QUERY_LENGTH = 80
const MAX_RESULTS = 12

function normalizeQuery(value: string | null | undefined) {
	return (value ?? '')
		.replace(/[\u0000-\u001F\u007F]/g, ' ')
		.trim()
		.slice(0, MAX_QUERY_LENGTH)
		.toLocaleLowerCase('es-PE')
}

/** Public, read-only catalog projection. Do not add inventory internals, users, carts or orders here. */
export async function searchPublicCatalog(rawQuery?: string | null) {
	const query = normalizeQuery(rawQuery)
	const products = await getStoreProducts()
	const results = products
		.filter((product) => {
			if (!query) return true
			const searchable = [product.name, product.brandName, product.categoryName, ...product.tagNames]
				.filter(Boolean)
				.join(' ')
				.toLocaleLowerCase('es-PE')
			return searchable.includes(query)
		})
		.slice(0, MAX_RESULTS)
		.map((product) => ({
			name: [product.brandName, product.name].filter(Boolean).join(' - '),
			category: product.categoryName,
			price: product.variant?.displayPrice ?? null,
			currency: 'PEN',
			availability: product.hasStock ? 'in_stock' : 'out_of_stock',
			url: `/producto/${encodeURIComponent(product.slug)}`,
		}))

	return { query, count: results.length, results }
}
