'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useState } from 'react'

import { formatPEN } from '@/utils/format'

import { upsertCartItem } from '../cartStorage'
import type { StoreCombo, StoreComboComponent } from '../data'

const ACTION = 'inline-flex min-h-11 shrink-0 items-center rounded-xl px-4 text-sm font-bold!'

/** Lo que acompaña a este producto: sus combos y las piezas que usa. */
export default function CompletePurchase({ combos, partners }: { combos: StoreCombo[]; partners: StoreComboComponent[] }) {
	const [addedId, setAddedId] = useState<string | null>(null)
	if (!combos.length && !partners.length) return null

	const addPartner = (partner: StoreComboComponent) => {
		const variant = partner.variants[0]
		upsertCartItem({
			productId: partner.productId,
			productName: partner.productName,
			productSlug: partner.productSlug,
			variantId: variant.id,
			sku: variant.sku,
			price: variant.displayPrice,
			quantity: 1,
			imageSrc: variant.images[0]?.src ?? partner.imageSrc,
		})
		setAddedId(partner.productId)
		window.setTimeout(() => setAddedId(null), 1400)
	}

	return (
		<ul className="divide-y divide-[#1f2a9b]/10 rounded-2xl border border-[#1f2a9b]/15 bg-white px-4">
			{partners.map((partner) => (
				<li key={partner.productId} className="flex items-center gap-3 py-3">
					<Image src={partner.imageSrc} alt="" width={64} height={64} className="h-16 w-16 shrink-0 rounded-xl bg-[#dcd5ff] object-contain p-1.5" />
					<div className="min-w-0 flex-1">
						<p className="text-sm font-bold leading-snug text-slate-900 sm:text-base">{partner.productName}</p>
						<p className="text-sm tabular-nums text-slate-600">{formatPEN(partner.variants[0]?.displayPrice ?? partner.displayPrice)}</p>
					</div>
					{partner.variants.length === 1 ? (
						<button type="button" onClick={() => addPartner(partner)} className={`${ACTION} border border-[#1f2a9b]/30 text-[#1f2a9b]!`}>
							{addedId === partner.productId ? 'Añadido' : 'Agregar'}
						</button>
					) : (
						<Link href={`/producto/${encodeURIComponent(partner.productSlug)}`} className={`${ACTION} border border-[#1f2a9b]/30 text-[#1f2a9b]!`}>
							Elegir sabor
						</Link>
					)}
				</li>
			))}
			{combos.map((combo) => (
				<li key={combo.id} className="flex items-center gap-3 py-3">
					<Image src={combo.imageUrl || '/itemhero.png'} alt="" width={64} height={64} className="h-16 w-16 shrink-0 rounded-xl bg-[#dcd5ff] object-contain p-1.5" />
					<div className="min-w-0 flex-1">
						<p className="text-sm font-bold leading-snug text-slate-900 sm:text-base">{combo.name}</p>
						<p className="text-sm tabular-nums text-slate-600">
							{formatPEN(combo.displayPrice)}
							{combo.savings > 0 ? <span className="font-bold text-emerald-700"> · Ahorras {formatPEN(combo.savings)}</span> : null}
						</p>
					</div>
					<Link href={`/combo/${encodeURIComponent(combo.slug)}`} className={`${ACTION} bg-[#1f2a9b] text-white!`}>
						Ver combo
					</Link>
				</li>
			))}
		</ul>
	)
}
