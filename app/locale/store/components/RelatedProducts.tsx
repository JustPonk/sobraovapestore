'use client'

import { Star } from 'lucide-react'
import type { StoreProduct } from '../data'
import { storefrontFrameClass } from '../storeStyles'
import ProductCard from './ProductCard'

export default function RelatedProducts({ products }: { products: StoreProduct[] }) {
	if (!products.length) return null

	return <section className={`${storefrontFrameClass} pb-16 sm:pb-20`}>
		<div className="flex items-center gap-2 pb-6"><Star className="h-6 w-6 shrink-0 text-[#1f2a9b]" fill="currentColor" /><h2 className="text-2xl font-black uppercase tracking-[0.12em] text-[#1f2a9b] sm:text-3xl">También te podría gustar</h2></div>
		<div className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-2 pb-6 pt-10 [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden">
			{products.map(product => <div key={product.id} className="w-[68vw] max-w-[260px] shrink-0 snap-center"><ProductCard product={product} /></div>)}
		</div>
		<div className="mx-auto hidden w-full max-w-[80rem] grid-cols-3 justify-items-center gap-x-6 gap-y-14 md:grid">
			{products.slice(0, 3).map(product => <div key={product.id} className="w-full max-w-[24rem]"><ProductCard product={product} /></div>)}
		</div>
	</section>
}
