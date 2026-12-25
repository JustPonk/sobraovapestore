import type { Metadata } from 'next'
import Link from 'next/link'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import MerchHero from '@/app/locale/merch/MerchHero'
import ProductCard from '@/app/locale/store/components/ProductCard'
import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'
import { getStoreProducts } from '@/app/locale/store/data'
import { isMerch } from '@/app/locale/store/filters'
import { hasPublishedTips } from '@/app/locale/tips/data'
import ProductReviews from '@/app/producto/[slug]/ProductReviews'
import { pageMetadata } from '@/utils/seo'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMetadata({
	title: 'Polos y merchandising Sobrao',
	description: 'El polo de Sobrao en 3D: míralo en el perchero, gíralo y pídelo. Azul marino, corte amplio y logo blanco al pecho. Envíos a todo el Perú.',
	path: '/merchandising',
})

const WHATSAPP = `https://wa.me/51960714471?text=${encodeURIComponent('Hola Sobrao, quiero el polo. ¿Qué tallas tienen y cuánto cuesta?')}`
const PRIMARY = 'pointer-events-auto inline-flex h-14 items-center justify-center rounded-full bg-[#ff4f79] px-8 text-lg font-bold text-[#0e0c33]! transition hover:bg-[#ff7a99] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white'

const DETAILS = [
	{ title: 'Corte amplio', text: 'Cae suelto, con la manga hasta cerca del codo.' },
	{ title: 'Azul marino', text: 'El color de la marca, de cuello a dobladillo.' },
	{ title: 'Logo al pecho', text: 'Sobrao en blanco, con su estrella.' },
]

export default async function MerchandisingPage() {
	const [all, showTips] = await Promise.all([
		getStoreProducts().catch((error) => {
			console.error('[Merchandising]', error)
			return []
		}),
		hasPublishedTips().catch(() => false),
	])
	const products = all.filter(isMerch)
	const main = products.find((product) => product.hasStock)
	const reviewed = main ?? products[0]

	return (
		<div className="min-h-screen bg-[#f8f7ff] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div>
			<StoreCategorySubnav activeFilter="merchandising" showTips={showTips} seamless />
			<main>
				<MerchHero>
					<h1 className="text-[clamp(3.25rem,14vw,5rem)] uppercase leading-[0.88] text-balance lg:text-[clamp(4.5rem,6.6vw,8rem)]">
						Sobrao se lleva puesto
					</h1>
					<p className="mx-auto mt-5 hidden max-w-sm text-xl leading-relaxed text-[#d3ceff] lg:mx-0 lg:block">
						Descuelga el polo, gíralo y míralo por delante y por detrás.
					</p>
					<div className="mt-8 hidden lg:block">
						{main ? (
							<Link href={`/producto/${encodeURIComponent(main.slug)}`} className={PRIMARY}>Elegir mi talla</Link>
						) : (
							<a href={WHATSAPP} target="_blank" rel="noreferrer" className={PRIMARY}>Pedir por WhatsApp</a>
						)}
					</div>
				</MerchHero>

				<section aria-labelledby="polo" className="mx-auto w-full max-w-[80rem] px-4 py-12 sm:px-6 lg:px-8 lg:py-20">
					<h2 id="polo" className="text-center text-5xl uppercase leading-none text-[#1f2a9b] lg:text-7xl">El polo Sobrao</h2>
					<dl className="mx-auto mt-8 grid max-w-5xl gap-6 text-center sm:grid-cols-3 lg:mt-12">
						{DETAILS.map((detail) => (
							<div key={detail.title}>
								<dt className="text-3xl uppercase leading-none text-[#1f2a9b] [font-family:var(--font-thunder)] lg:text-4xl">{detail.title}</dt>
								<dd className="mx-auto mt-2 max-w-[16rem] text-base leading-relaxed text-slate-700">{detail.text}</dd>
							</div>
						))}
					</dl>
					{products.length ? (
						<div className="mt-12 grid grid-cols-2 justify-center gap-3 sm:gap-5 lg:grid-cols-[repeat(auto-fit,minmax(0,19rem))]">
							{products.map((product) => <ProductCard key={product.id} product={product} />)}
						</div>
					) : (
						<div className="mx-auto mt-12 flex max-w-4xl flex-col items-center gap-6 rounded-3xl bg-[#2b1f97] px-6 py-10 text-center text-white sm:flex-row sm:justify-between sm:px-10 sm:text-left">
							<div>
								<h3 className="text-4xl uppercase leading-none lg:text-5xl">¿Quieres el tuyo?</h3>
								<p className="mt-2 text-lg text-[#d3ceff]">Escríbenos y te decimos tallas, precio y entrega.</p>
							</div>
							<a href={WHATSAPP} target="_blank" rel="noreferrer" className={`${PRIMARY} shrink-0`}>Pedir por WhatsApp</a>
						</div>
					)}
				</section>

				{reviewed ? (
					<ProductReviews productId={reviewed.id} rating={reviewed.rating} count={reviewed.reviewCount} />
				) : (
					<section aria-labelledby="opiniones-merch" className="mx-auto w-full max-w-4xl px-4 pb-16 text-center sm:px-6 lg:pb-24">
						<h2 id="opiniones-merch" className="text-4xl uppercase leading-none text-[#1f2a9b] lg:text-5xl">Opiniones</h2>
						<p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-slate-700">
							Todavía no hay. Aquí saldrán las de quienes compren el polo y ya lo hayan recibido.
						</p>
					</section>
				)}
			</main>
			<Footer />
		</div>
	)
}
