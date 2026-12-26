import { NextResponse } from 'next/server'

import { getStoreProducts } from '@/app/locale/store/data'
import { isMerch } from '@/app/locale/store/filters'
import { productPuffs } from '@/app/locale/store/searchDoc'
import type { AssistantOption } from '@/utils/assistant'
import { descriptionBlocks } from '@/utils/productFacts'
import { flavorFamilies } from '@/utils/smartSearch'

export const dynamic = 'force-dynamic'

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

/** Sabores que se pueden comprar ahora mismo, con su precio real. */
export async function GET() {
	try {
		const products = await getStoreProducts()
		const options: AssistantOption[] = products
			// La batería suelta y los polos no son un sabor que elegir.
			.filter((product) => !isMerch(product) && !/bater[ií]a/i.test(product.name))
			.sort((left, right) => right.importance - left.importance)
			.flatMap((product) => {
				const warning = descriptionBlocks(product.description ?? '').find(({ type }) => type === 'note')
				return product.variants
					.filter((variant) => variant.stockAvailable > 0)
					.map((variant) => ({
						variantId: variant.id,
						productId: product.id,
						name: product.name,
						flavor: variant.name ?? '',
						slug: product.slug,
						image: variant.images[0]?.src ?? product.imageSrc,
						price: variant.displayPrice,
						puffs: productPuffs(product.description),
						families: flavorFamilies(variant.name ?? ''),
						note: warning && 'text' in warning ? capitalize(warning.text.replace(/^importante:\s*/i, '')) : null,
					}))
			})
		return NextResponse.json({ options })
	} catch (error) {
		console.error('[api/assistant] no se pudo cargar el catálogo:', error)
		return NextResponse.json({ options: [] }, { status: 503 })
	}
}
