import type { Metadata } from 'next'
import { pageMetadata } from '@/utils/seo'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { storefrontFrameClass } from '@/app/locale/store/storeStyles'

export const metadata: Metadata = pageMetadata({
	title: 'Contacto',
	description:
		'Canales oficiales de atención de Sobrao Vape Store: WhatsApp, Instagram y correo.',
	path: '/contacto',
})

export default function ContactoPage() {
	return (
		<div className="min-h-screen bg-[linear-gradient(180deg,#f9f8ff_0%,#ffffff_100%)] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div>
			<main className="pt-24 sm:pt-28">
				<section className={`${storefrontFrameClass} py-10 sm:py-16`}>
					<p className="text-xs font-black uppercase tracking-[0.22em] text-[#ff4f79]">Atención oficial</p>
					<h1 className="mt-3 text-4xl font-black uppercase text-[#1f2a9b] sm:text-6xl">Contacto</h1>
					<div className="mt-7 grid max-w-3xl gap-4 text-base text-slate-700 sm:grid-cols-2">
						<a className="rounded-2xl border border-indigo-100 bg-white p-5 font-bold transition hover:border-[#1f2a9b]" href="https://wa.me/51960714471" target="_blank" rel="noreferrer">WhatsApp<br /><span className="font-medium text-slate-500">+51 960 714 471</span></a>
						<a className="rounded-2xl border border-indigo-100 bg-white p-5 font-bold transition hover:border-[#1f2a9b]" href="https://www.instagram.com/sobraostorepe/" target="_blank" rel="noreferrer">Instagram<br /><span className="font-medium text-slate-500">@sobraostorepe</span></a>
						<a className="rounded-2xl border border-indigo-100 bg-white p-5 font-bold transition hover:border-[#1f2a9b]" href="mailto:admin@sobraostore.com">Correo corporativo<br /><span className="font-medium text-slate-500">admin@sobraostore.com</span></a>
						<a className="rounded-2xl border border-indigo-100 bg-white p-5 font-bold transition hover:border-[#1f2a9b]" href="mailto:sobraovapestore@gmail.com">Correo<br /><span className="font-medium text-slate-500">sobraovapestore@gmail.com</span></a>
						<div className="rounded-2xl border border-indigo-100 bg-white p-5 font-bold">Ubicación<br /><span className="font-medium text-slate-500">San Miguel, Lima, Perú</span></div>
					</div>
				</section>
			</main>
			<Footer />
		</div>
	)
}
