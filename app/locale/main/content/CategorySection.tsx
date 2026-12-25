import Image from 'next/image'
import Link from 'next/link'

import type { StoreCombo, StoreProduct } from '@/app/locale/store/data'
import { storeFilters } from '@/app/locale/store/filters'

const COPY: Record<string, string> = {
	desechables: 'Listos para usar',
	equipos: 'Compactos y recambiables',
	recargables: 'Para usar una y otra vez',
	merchandising: 'Accesorios Sobrao',
}

/** Accesos a la tienda por categoría. Una categoría sin productos en stock no se muestra. */
export default function CategorySection({ products, combos }: { products: StoreProduct[]; combos: StoreCombo[] }) {
	const inStock = products.filter((product) => product.variants.some((variant) => variant.stockAvailable > 0))
	const tiles = storeFilters
		.filter((filter) => filter.key in COPY)
		.flatMap((filter) => {
			const product = inStock.find((item) => filter.matchers.some((matcher) => item.filterSlugs.includes(matcher)))
			return product ? [{ key: filter.key, label: filter.label, copy: COPY[filter.key], image: product.imageSrc }] : []
		})
	const combo = combos.find((item) => item.hasStock)
	if (combo) tiles.push({ key: 'promociones', label: 'Combos y promos', copy: 'Llévate más por menos', image: combo.imageUrl })
	if (!tiles.length) return null

	return (
		<section aria-labelledby="categorias" className="mx-auto w-full max-w-[80rem] px-4 pt-2 sm:px-6 lg:px-8">
			<h2 id="categorias" className="pb-5 text-center text-4xl uppercase leading-none text-[#1f2a9b] sm:text-5xl lg:pb-8 lg:text-6xl">
				¿Qué estás buscando?
			</h2>
			<ul className="grid gap-3 sm:auto-cols-fr sm:grid-flow-col sm:gap-5">
				{tiles.map((tile) => (
					<li key={tile.key}>
						<Link
							href={tile.key === 'merchandising' ? '/merchandising' : `/tienda?filter=${tile.key}`}
							className="group flex h-28 items-center overflow-hidden rounded-2xl bg-[#2b1f97] pl-5 text-white! focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#ff4f79] sm:h-auto sm:flex-col-reverse sm:items-start sm:pl-0"
						>
							<span className="min-w-0 flex-1 sm:px-5 sm:py-4">
								<span className="block text-3xl uppercase leading-none [font-family:var(--font-thunder)] lg:text-4xl">{tile.label}</span>
								<span className="mt-1 block text-sm text-[#d3ceff]">{tile.copy}</span>
							</span>
							<span className="relative h-full w-36 shrink-0 bg-[radial-gradient(closest-side,#c9c2ff_0%,#8f84ee_36%,#4c3fc6_70%,#2b1f97_100%)] sm:h-52 sm:w-full lg:h-64">
								<Image
									src={tile.image}
									alt=""
									fill
									sizes="(max-width: 640px) 144px, 400px"
									className="object-contain p-3 transition-transform duration-300 ease-out motion-safe:group-hover:scale-[1.05] sm:p-6"
								/>
							</span>
						</Link>
					</li>
				))}
			</ul>
		</section>
	)
}
