import { productFacts } from '@/utils/productFacts'
import type { SearchDoc } from '@/utils/smartSearch'

import type { StoreCombo, StoreProduct, StoreVariantSummary } from './data'

/** «Hasta 15,000» → 15000. */
export function productPuffs(description: string | null): number | null {
	const fact = productFacts(description).find(({ label }) => label === 'Caladas')
	return fact ? Number(fact.value.replace(/\D/g, '')) || null : null
}

export function productSearchDoc(product: StoreProduct): SearchDoc {
	return {
		name: product.name,
		brand: product.brandName,
		category: product.categoryName,
		tags: [...product.tagNames, ...(product.isPromoted ? ['promociones'] : [])],
		price: product.variant?.displayPrice ?? 0,
		puffs: productPuffs(product.description),
		hasStock: product.variants.some((variant) => variant.stockAvailable > 0),
		flavors: product.variants.map((variant) => ({ name: variant.name ?? '', inStock: variant.stockAvailable > 0 })),
	}
}

export function comboSearchDoc(combo: StoreCombo): SearchDoc {
	return {
		name: combo.name,
		brand: combo.brandName,
		category: combo.categoryName,
		tags: ['combo', 'promociones'],
		price: combo.displayPrice,
		hasStock: combo.hasStock,
		flavors: [],
	}
}

/** El sabor que coincidió con la búsqueda, si fue un sabor y no el producto. */
export function matchedVariant(product: StoreProduct, flavor: number | null): StoreVariantSummary | null {
	return flavor === null ? null : (product.variants[flavor] ?? null)
}
