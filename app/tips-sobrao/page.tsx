import type { Metadata } from 'next'
import { getImageProps } from 'next/image'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'
import { getPublishedTips } from '@/app/locale/tips/data'
import { pageMetadata } from '@/utils/seo'

import TipCard from './TipCard'

export const dynamic = 'force-dynamic'

export async function generateMetadata(): Promise<Metadata> {
	const tips = await getPublishedTips().catch(() => [])
	return {
		...pageMetadata({
			title: 'Guías de vape en Perú: originales, duración y ley',
			description: 'Guías claras de Sobrao: cómo reconocer un vape original, cuánto dura de verdad y qué dice la ley en Perú. Solo para mayores de 18 años.',
			path: '/tips-sobrao',
		}),
		// Sin artículos de verdad, no conviene que Google la muestre.
		...(tips.length ? {} : { robots: { index: false } }),
	}
}

function TipsHero() {
	const common = { alt: '', sizes: '100vw', quality: 75, loading: 'eager' as const, fetchPriority: 'high' as const }
	const { props: desktop } = getImageProps({ ...common, src: '/tips/hero.webp', width: 2400, height: 1100 })
	const { props: mobile } = getImageProps({ ...common, src: '/tips/hero-movil.webp', width: 1000, height: 1050 })
	return (
		<section className="relative flex flex-col overflow-hidden bg-[#060420] text-white lg:block lg:h-[calc(9.75rem+clamp(28rem,38vw,44rem))]">
			<div className="relative z-10 px-6 pt-44 text-center sm:pt-48 lg:absolute lg:inset-y-0 lg:left-0 lg:flex lg:w-[52%] lg:flex-col lg:justify-center lg:pl-16 lg:pr-0 lg:pt-40 lg:text-left xl:pl-24">
				<h1 className="text-[clamp(3.5rem,15vw,5rem)] uppercase leading-[0.88] text-balance lg:text-[clamp(4.5rem,7vw,8rem)]">
					Guías de vape sin vueltas
				</h1>
				<p className="mx-auto mt-4 max-w-md text-lg leading-relaxed text-[#d3ceff] lg:mx-0 lg:mt-6 lg:text-xl">
					Cómo reconocer un original, cuánto dura de verdad y qué dice la ley en Perú.
				</p>
			</div>
			<picture>
				<source media="(min-width: 1024px)" srcSet={desktop.srcSet} sizes="100vw" />
				<img
					{...mobile}
					alt=""
					className="-mt-14 h-auto w-full [mask-image:linear-gradient(transparent,#000_22%)] sm:mx-auto sm:max-w-xl lg:absolute lg:bottom-0 lg:right-0 lg:mt-0 lg:h-[calc(100%-9.75rem)] lg:w-auto lg:max-w-none lg:[mask-image:linear-gradient(90deg,transparent,#000_30%)]"
				/>
			</picture>
		</section>
	)
}

export default async function TipsPage() {
	const tips = await getPublishedTips().catch(() => [])
	const [first, ...rest] = tips
	return (
		<div className="min-h-screen bg-[#f8f7ff] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div>
			<StoreCategorySubnav activeFilter="tips-sobrao" showTips={tips.length > 0} seamless />
			<main>
				<TipsHero />
				<div className="mx-auto w-full max-w-[80rem] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
					{first ? (
						<div className="grid gap-5 md:grid-cols-2 lg:gap-7">
							<div className="md:col-span-2"><TipCard tip={first} featured /></div>
							{rest.map((tip) => <TipCard key={tip.id} tip={tip} />)}
						</div>
					) : (
						<p className="py-10 text-center text-lg text-slate-700">Estamos preparando las primeras guías. Vuelve pronto.</p>
					)}
					<p className="mx-auto mt-10 max-w-2xl text-center text-sm leading-relaxed text-slate-600">
						Los vapes contienen nicotina, una sustancia adictiva. Contenido informativo para mayores de 18 años.
					</p>
				</div>
			</main>
			<Footer />
		</div>
	)
}
