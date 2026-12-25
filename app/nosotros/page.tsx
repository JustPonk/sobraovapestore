import type { Metadata } from 'next'
import { pageMetadata } from '@/utils/seo'
import Link from 'next/link'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { storefrontFrameClass } from '@/app/locale/store/storeStyles'

export const metadata: Metadata = pageMetadata({
	title: 'Nosotros',
	description:
		'Conoce Sobrao Vape Store, tienda online peruana para mayores de 18 años.',
	path: '/nosotros',
})

export default function NosotrosPage() {
	return (
		<div className="min-h-screen bg-[linear-gradient(180deg,#f9f8ff_0%,#ffffff_100%)] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div>
			<main className="pt-24 sm:pt-28">
				<section className={`${storefrontFrameClass} py-10 sm:py-16`}>
					<p className="text-xs font-black uppercase tracking-[0.22em] text-[#ff4f79]">Sobrao Vape Store</p>
					<h1 className="mt-3 text-4xl font-black uppercase text-[#1f2a9b] sm:text-6xl">Nosotros</h1>
					<div className="mt-7 max-w-3xl space-y-5 text-base leading-8 text-slate-700 sm:text-lg">
						<p>Sobrao Vape Store SAC es una tienda online peruana de productos de vapeo y accesorios para personas mayores de 18 años.</p>
						<p>Ofrecemos catálogo, promociones, atención por WhatsApp y entregas coordinadas en Lima y provincias.</p>
						<p>Estamos ubicados en San Miguel, Lima, Perú. Para consultas sobre productos, pagos o envíos, utiliza nuestros canales oficiales.</p>
					</div>
					<Link href="/contacto" className="mt-8 inline-flex rounded-xl bg-[#1f2a9b] px-5 py-3 text-xs font-black uppercase tracking-[0.12em] text-white transition hover:bg-[#2b1f97]">Contactar a Sobrao</Link>
				</section>
			</main>
			<Footer />
		</div>
	)
}
