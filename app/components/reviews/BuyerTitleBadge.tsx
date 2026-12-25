import { Crown, Gem, ShoppingBag, Star, type LucideIcon } from 'lucide-react'

import type { BuyerTitle, BuyerTitleId } from '@/utils/reviews'

const STYLES: Record<BuyerTitleId, { icon: LucideIcon; className: string }> = {
	cliente: { icon: ShoppingBag, className: 'bg-indigo-50 text-[#1f2a9b]' },
	vip: { icon: Star, className: 'bg-[#1f2a9b] text-white' },
	magnate: { icon: Gem, className: 'bg-gradient-to-r from-[#0e0c33] to-[#3b2a6b] text-[#ffe08a]' },
	leyenda: { icon: Crown, className: 'bg-gradient-to-r from-[#c2184a] to-[#1f2a9b] text-white' },
}

/** Título del comprador: lo desbloquea con sus compras. */
export default function BuyerTitleBadge({ title }: { title: BuyerTitle }) {
	const { icon: Icon, className } = STYLES[title.id]
	return (
		<span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${className}`}>
			<Icon className="h-3.5 w-3.5" fill={title.id === 'cliente' ? 'none' : 'currentColor'} fillOpacity={title.id === 'magnate' ? 0.25 : 1} aria-hidden="true" />
			{title.label}
		</span>
	)
}
