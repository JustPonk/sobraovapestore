import { PackageCheck, ShoppingBag, Smartphone } from 'lucide-react'

import { FREE_SHIPPING_FROM, SHIPPING_LIMA, SHIPPING_PROVINCE } from '@/utils/shipping'

const STEPS = [
	{ icon: ShoppingBag, title: 'Elige tu vape', text: 'Escoge el producto y el sabor. Solo puedes agregar lo que hay en stock.' },
	{ icon: Smartphone, title: 'Paga con Yape', text: 'Al final del pedido verás el código QR y el monto exacto.' },
	{
		icon: PackageCheck,
		title: 'Recíbelo con Shalom',
		text: `S/ ${SHIPPING_LIMA} en Lima y S/ ${SHIPPING_PROVINCE} a provincias. Gratis desde S/ ${FREE_SHIPPING_FROM}.`,
	},
]

export default function HowToBuy() {
	return (
		<section aria-labelledby="como-comprar" className="mx-auto w-full max-w-[80rem] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
			<div className="rounded-3xl bg-[#ece7ff] px-5 py-8 sm:px-10 sm:py-12">
				<h2 id="como-comprar" className="pb-7 text-center text-4xl uppercase leading-none text-[#1f2a9b] sm:text-5xl lg:pb-10 lg:text-6xl">
					Cómo comprar
				</h2>
				<ol className="grid gap-7 md:grid-cols-3 md:gap-10">
					{STEPS.map(({ icon: Icon, title, text }, index) => (
						<li key={title} className="flex gap-4 md:flex-col md:items-center md:text-center">
							<span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-[#1f2a9b] text-white">
								<Icon className="h-7 w-7" aria-hidden="true" />
							</span>
							<div>
								<h3 className="text-2xl uppercase leading-none text-[#1f2a9b] lg:text-3xl">{index + 1}. {title}</h3>
								<p className="mt-2 max-w-[32ch] leading-relaxed text-slate-700">{text}</p>
							</div>
						</li>
					))}
				</ol>
			</div>
		</section>
	)
}
