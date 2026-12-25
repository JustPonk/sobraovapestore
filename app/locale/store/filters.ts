import type { StoreFilterKey } from './data'

export const storeFilters: Array<{
	key: StoreFilterKey
	label: string
	matchers: string[]
}> = [
	{ key: 'tienda', label: 'Tienda', matchers: [] },
	{ key: 'promociones', label: 'Promociones', matchers: ['promociones'] },
	{ key: 'desechables', label: 'Desechables', matchers: ['desechables', 'desechable'] },
	{ key: 'equipos', label: 'Pods', matchers: ['equipos', 'equipo', 'pods', 'pod'] },
	{ key: 'recargables', label: 'Recargables', matchers: ['dispositivos', 'dispositivo', 'recargables', 'recargable'] },
	{ key: 'merchandising', label: 'Merchandising', matchers: ['merchandising', 'merch'] },
	{ key: 'tips-sobrao', label: 'Tips Sobrao', matchers: ['tips-sobrao', 'tips', 'sobrao'] },
]

export const defaultStoreFilter: StoreFilterKey = 'tienda'

export function resolveActiveFilter(rawFilter: string | null | undefined): StoreFilterKey {
	if (rawFilter === 'dispositivos') return 'recargables'
	const matchingFilter = storeFilters.find((filter) => filter.key === rawFilter)
	return matchingFilter?.key ?? defaultStoreFilter
}

/** Ropa y accesorios de la marca: sus opciones son tallas, no sabores. */
export function isMerch(product: { filterSlugs: string[] }): boolean {
	return product.filterSlugs.some((slug) => slug === 'merchandising' || slug === 'merch')
}
