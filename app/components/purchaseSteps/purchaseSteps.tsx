import { Check } from 'lucide-react'

export type PurchaseStep = 'carrito' | 'datos' | 'revisar' | 'pagar' | 'listo'

const steps: Array<{ id: PurchaseStep; label: string }> = [
	{ id: 'carrito', label: 'Carrito' },
	{ id: 'datos', label: 'Tus datos' },
	{ id: 'revisar', label: 'Revisar' },
	{ id: 'pagar', label: 'Pagar' },
]

/** Guía única de la compra, del carrito al pago. */
export default function PurchaseSteps({ current }: { current: PurchaseStep }) {
	const index = steps.findIndex((step) => step.id === current)
	const active = index < 0 ? steps.length : index

	return (
		<nav aria-label="Pasos de la compra" className="mx-auto w-full max-w-xl">
			<ol className="grid grid-cols-4">
				{steps.map((step, i) => {
					const done = i < active
					return (
						<li key={step.id} aria-current={i === active ? 'step' : undefined} className="relative flex flex-col items-center gap-1.5 text-center">
							{i > 0 ? <span aria-hidden="true" className={`absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${i <= active ? 'bg-[#2b1f97]' : 'bg-[#2b1f97]/15'}`} /> : null}
							<span
								className={`relative grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${
									i <= active ? 'bg-[#2b1f97] text-white' : 'bg-[#e6e3ff] text-[#2b1f97]/70'
								} ${i === active ? 'ring-4 ring-[#2b1f97]/20' : ''}`}
							>
								{done ? <Check aria-hidden="true" className="h-4 w-4" /> : i + 1}
							</span>
							<span className={`text-[0.82rem] leading-tight sm:text-[0.95rem] ${i === active ? 'font-black text-[#0e0c33]' : 'font-medium text-[#0e0c33]/70'}`}>
								{step.label}
								{done ? <span className="sr-only"> (hecho)</span> : null}
							</span>
						</li>
					)
				})}
			</ol>
		</nav>
	)
}
