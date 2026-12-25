import { Crown, Flame, Heart, Star, type LucideIcon } from 'lucide-react'

import type { BuyerTitle, BuyerTitleId } from '@/utils/reviews'

const STYLES: Record<BuyerTitleId, { icon: LucideIcon; className: string }> = {
	cliente: { icon: Star, className: 'bg-indigo-50 text-[#1f2a9b]' },
	fan: { icon: Heart, className: 'bg-[#ffe3ea] text-[#b3123f]' },
	pro: { icon: Flame, className: 'bg-[#1f2a9b] text-white' },
	leyenda: { icon: Crown, className: 'bg-gradient-to-r from-[#c2184a] to-[#1f2a9b] text-white' },
}

/** Título del comprador según lo que lleva gastado en la tienda. */
export default function BuyerTitleBadge({ title }: { title: BuyerTitle }) {
	const { icon: Icon, className } = STYLES[title.id]
	return (
		<span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${className}`}>
			<Icon className="h-3.5 w-3.5" fill="currentColor" aria-hidden="true" />
			{title.label}
		</span>
	)
}
