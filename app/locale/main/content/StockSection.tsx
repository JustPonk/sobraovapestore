import Link from 'next/link'

import ProductCard from '@/app/locale/store/components/ProductCard'
import type { StoreProduct } from '@/app/locale/store/data'

const MAX_ITEMS = 4

const stockOf = (product: StoreProduct) => product.variants.reduce((sum, variant) => sum + Math.max(0, variant.stockAvailable), 0)

/** Para comprar sin salir de la portada. Primero lo que no sale ya en promociones y, después, lo que más stock tiene. */
export default function StockSection({ products }: { products: StoreProduct[] }) {
	const items = products
		.filter((product) => stockOf(product) > 0)
		.sort((left, right) => Number(left.isPromoted) - Number(right.isPromoted) || stockOf(right) - stockOf(left))
		.slice(0, MAX_ITEMS)
	if (!items.length) return null

	return (
		<section aria-labelledby="disponibles" className="mx-auto w-full max-w-[80rem] px-3 py-8 sm:px-6 sm:py-12 lg:px-8">
			<h2 id="disponibles" className="pb-6 text-center text-4xl uppercase leading-none text-[#1f2a9b] sm:text-5xl lg:pb-9 lg:text-6xl">
				Disponibles ahora
			</h2>
			<ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
				{items.map((product) => (
					<li key={product.id}><ProductCard product={product} /></li>
				))}
			</ul>
			<div className="flex justify-center pt-7">
				<Link
					href="/tienda"
					className="inline-flex min-h-12 items-center rounded-full bg-[#1f2a9b] px-8 text-base font-bold text-white! transition hover:bg-[#2b1f97]"
				>
					Ver toda la tienda
				</Link>
			</div>
		</section>
	)
}
