import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { pageMetadata } from '@/utils/seo'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import Store from '@/app/locale/store/store'
import StoreScrollTop from './StoreScrollTop'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export const metadata: Metadata = pageMetadata({
	title: 'Tienda de vapes',
	description:
		'Compra vapes originales en Lima: desechables, pods, equipos y combos con precio y stock al día. Envíos a todo el Perú. Solo mayores de 18 años.',
	path: '/tienda',
})

interface TiendaPageProps {
	searchParams?: Promise<{ filter?: string; q?: string }>
}

export default async function TiendaPage({ searchParams }: TiendaPageProps) {
	const resolvedSearchParams = await searchParams
	// Merchandising tiene su propia tienda.
	if (resolvedSearchParams?.filter === 'merchandising' && !resolvedSearchParams.q) redirect('/merchandising')

	return (
		<div className="min-h-screen overflow-x-clip bg-[radial-gradient(circle_at_top,rgba(143,104,255,0.16),transparent_28%),linear-gradient(180deg,#f9f8ff_0%,#f5f3ff_40%,#ffffff_100%)] text-slate-900">
			{/* La clave la vuelve a montar al cambiar de categoría: la lista nueva se ve desde arriba. */}
			<StoreScrollTop key={resolvedSearchParams?.filter ?? 'tienda'} />
			<div className="fixed inset-x-0 top-0 z-[60]">
				<Navbar />
			</div>

			<main className="pt-40 sm:pt-40 lg:pt-56">
				<section className="w-full bg-[url('/BGContent.png')] bg-cover bg-center bg-no-repeat">
					<Store
						activeFilterParam={resolvedSearchParams?.filter}
						searchQueryParam={resolvedSearchParams?.q}
					/>
				</section>
			</main>

			<Footer />
		</div>
	)
}
