import type { Metadata } from 'next'

import { LegalNav } from '@/app/components/legal/LegalPage'
import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { getBusinessIdentity } from '@/utils/business'
import { pageMetadata } from '@/utils/seo'

import ComplaintForm from './ComplaintForm'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = pageMetadata({
	title: 'Libro de Reclamaciones',
	description: 'Libro de Reclamaciones virtual de Sobrao Vape Store. Registra un reclamo o una queja y recibe respuesta en un máximo de 15 días hábiles.',
	path: '/libro-de-reclamaciones',
})

export default async function LibroPage() {
	const business = await getBusinessIdentity()
	return (
		<div className="min-h-screen bg-[#f9f8ff] text-slate-900 print:bg-white">
			<div className="fixed inset-x-0 top-0 z-[60] print:hidden"><Navbar /></div>
			<main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-32 sm:px-6 sm:pt-36 print:p-0">
				<LegalNav path="/libro-de-reclamaciones" />
				<h1 className="mt-8 text-5xl uppercase leading-none text-[#1f2a9b] sm:text-6xl">Libro de Reclamaciones</h1>
				<p className="mt-3 leading-relaxed text-slate-700">
					{business.name}
					{business.ruc ? `, RUC ${business.ruc}` : ''}
					<br />
					{business.address}
				</p>
				<ComplaintForm />
			</main>
			<div className="print:hidden"><Footer /></div>
		</div>
	)
}
