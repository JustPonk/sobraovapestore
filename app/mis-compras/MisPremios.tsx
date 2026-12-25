'use client'

import { useState } from 'react'
import { Check, Copy, Gift, Ticket, Truck } from 'lucide-react'

import type { EarnedReward } from '@/utils/rewards'

const INFO = {
	envio: { icon: Truck, title: 'Envío gratis', hint: 'Escribe el código en tu carrito. Sirve para un pedido.' },
	cupon: { icon: Ticket, title: 'Cupón de S/ 10', hint: 'Escribe el código en tu carrito. Sirve para un pedido.' },
	sorpresa: { icon: Gift, title: 'Sorpresa Sobrao', hint: 'Escríbenos y coordinamos la entrega.' },
} as const

/** Premios ganados que todavía se pueden usar o reclamar. */
export default function MisPremios({ rewards, whatsapp }: { rewards: EarnedReward[]; whatsapp: string }) {
	const [copied, setCopied] = useState<string | null>(null)
	const active = rewards.filter((r) => (r.status === 'disponible' && r.code) || r.status === 'pendiente')
	if (!active.length) return null

	async function copy(reward: EarnedReward) {
		try {
			await navigator.clipboard.writeText(reward.code ?? '')
			setCopied(reward.id)
		} catch {
			/* sin permiso para copiar: el código está a la vista */
		}
	}

	return (
		<section aria-label="Mis premios" className="mt-5">
			<h2 className="text-lg font-black uppercase tracking-[0.02em] text-[#1f2a9b]">Mis premios</h2>
			<ul className="mt-3 grid gap-3 sm:grid-cols-2">
				{active.map((reward) => {
					const { icon: Icon, title, hint } = INFO[reward.tier]
					return (
						<li key={reward.id} className="flex flex-col gap-3 rounded-2xl border border-[#dedcff] bg-white p-4">
							<div className="flex gap-3">
								<span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#dedcff] text-[#2b1f97]">
									<Icon className="h-5 w-5" aria-hidden="true" />
								</span>
								<div className="min-w-0">
									<p className="font-black text-[#0e0c33]">{title}</p>
									<p className="text-sm text-slate-600">{hint}</p>
								</div>
							</div>
							{reward.tier === 'sorpresa' ? (
								<a
									href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola, gané la Sorpresa Sobrao en Mis compras y quiero coordinar la entrega.')}`}
									target="_blank"
									rel="noopener noreferrer"
									className="mt-auto inline-flex min-h-11 items-center justify-center rounded-xl bg-[#2b1f97] px-4 text-sm font-bold text-white! transition hover:bg-[#1f2a9b]"
								>
									Reclamar por WhatsApp
								</a>
							) : (
								<button
									type="button"
									onClick={() => copy(reward)}
									className="mt-auto inline-flex min-h-11 items-center justify-between gap-3 rounded-xl border border-dashed border-[#2b1f97] px-4 text-sm font-bold! text-[#2b1f97] transition hover:bg-[#f5f3ff]"
								>
									<span className="tracking-wider">{reward.code}</span>
									<span className="inline-flex items-center gap-1.5" aria-live="polite">
										{copied === reward.id ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
										{copied === reward.id ? 'Copiado' : 'Copiar'}
									</span>
								</button>
							)}
						</li>
					)
				})}
			</ul>
		</section>
	)
}
