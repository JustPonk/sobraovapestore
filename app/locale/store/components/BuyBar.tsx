'use client'

import { useEffect, useState, type RefObject } from 'react'

import { formatPEN } from '@/utils/format'

interface BuyBarProps {
	/** Botones de compra de la página: la barra aparece cuando no están a la vista. */
	watch: RefObject<HTMLElement | null>
	flavor: string | null
	price: number
	isAdded: boolean
	isOutOfStock: boolean
	onAddToCart: () => void
}

/** Barra fija de compra para celular. */
export default function BuyBar({ watch, flavor, price, isAdded, isOutOfStock, onAddToCart }: BuyBarProps) {
	const [visible, setVisible] = useState(false)

	useEffect(() => {
		const target = watch.current
		if (!target) return
		const observer = new IntersectionObserver(([entry]) => setVisible(!entry.isIntersecting))
		observer.observe(target)
		return () => observer.disconnect()
	}, [watch])

	useEffect(() => {
		document.documentElement.toggleAttribute('data-buy-bar', visible)
		return () => document.documentElement.removeAttribute('data-buy-bar')
	}, [visible])

	return (
		<div
			inert={!visible}
			className={`fixed inset-x-0 bottom-0 z-[65] flex items-center gap-3 border-t border-[#1f2a9b]/15 bg-white px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-10px_28px_rgba(31,42,155,0.14)] transition-transform duration-300 ease-out motion-reduce:transition-none lg:hidden ${
				visible ? 'translate-y-0' : 'translate-y-full'
			}`}
		>
			<div className="min-w-0 flex-1">
				<p className="text-xl font-black leading-tight tabular-nums text-[#1f2a9b]">{formatPEN(price)}</p>
				{flavor ? <p className="truncate text-sm text-slate-600">{flavor}</p> : null}
			</div>
			<button
				type="button"
				onClick={onAddToCart}
				disabled={isOutOfStock}
				className="h-12 shrink-0 rounded-xl bg-[#1f2a9b] px-5 text-base font-bold! text-white! disabled:bg-slate-300"
			>
				{isOutOfStock ? 'Sin stock' : isAdded ? 'Añadido' : 'Agregar al carrito'}
			</button>
		</div>
	)
}
