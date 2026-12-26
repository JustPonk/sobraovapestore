import type { ReactNode } from 'react'
import Link from 'next/link'
import { BookOpenText, ChevronDown, Mail } from 'lucide-react'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'

export interface LegalSection {
	id: string
	title: string
	body: ReactNode
}

const DOCUMENTS = [
	{ href: '/terminos-y-condiciones', label: 'Términos' },
	{ href: '/politica-de-privacidad', label: 'Privacidad' },
	{ href: '/libro-de-reclamaciones', label: 'Reclamos' },
]

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1f97]'

function Index({ sections }: { sections: LegalSection[] }) {
	return (
		<ol className="space-y-0.5">
			{sections.map(({ id, title }) => (
				<li key={id}>
					<a href={`#${id}`} className={`block rounded-xl px-3 py-2 text-[0.95rem] font-medium leading-snug text-[#0e0c33]/80! transition hover:bg-[#dedcff] hover:text-[#0e0c33]! ${FOCUS}`}>
						{title}
					</a>
				</li>
			))}
		</ol>
	)
}

/** Pestañas entre los documentos legales. */
export function LegalNav({ path }: { path: string }) {
	return (
		<nav aria-label="Documentos legales" className="flex flex-wrap gap-2 print:hidden">
			{DOCUMENTS.map(({ href, label }) => (
				<Link
					key={href}
					href={href}
					aria-current={href === path ? 'page' : undefined}
					className={`inline-flex min-h-11 items-center rounded-full border px-4 text-[0.95rem] font-bold transition ${FOCUS} ${
						href === path ? 'border-[#2b1f97] bg-[#2b1f97] text-white!' : 'border-[#2b1f97]/25 bg-white text-[#2b1f97]! hover:bg-[#dedcff]'
					}`}
				>
					{label}
				</Link>
			))}
		</nav>
	)
}

/** Página legal: lo esencial arriba, índice y secciones cortas. */
export default function LegalPage({
	path,
	title,
	updated,
	intro,
	summary,
	sections,
}: {
	path: string
	title: string
	/** Fecha del último cambio de texto. Se actualiza a mano al editarlo. */
	updated: string
	intro: ReactNode
	summary: Array<{ title: string; text: string }>
	sections: LegalSection[]
}) {
	return (
		<div className="min-h-screen bg-[#f8f7ff] text-[#0e0c33]">
			<div className="fixed inset-x-0 top-0 z-[60] print:hidden">
				<Navbar />
			</div>

			<main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-32 sm:px-6 sm:pt-36 lg:pb-24 print:pt-0">
				<LegalNav path={path} />

				<h1 className="mt-8 text-5xl uppercase leading-[0.95] text-[#1f2a9b] sm:text-6xl lg:text-7xl">{title}</h1>
				<p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#0e0c33]/80">{intro}</p>
				<p className="mt-2 text-[0.95rem] text-[#0e0c33]/70">Última actualización: {updated}</p>

				<section aria-labelledby="lo-esencial" className="mt-8 rounded-3xl bg-[#0e0c33] p-6 text-white sm:p-8">
					<h2 id="lo-esencial" className="text-3xl uppercase leading-none text-white">Lo esencial</h2>
					<dl className="mt-5 grid gap-x-8 gap-y-5 sm:grid-cols-2">
						{summary.map((item) => (
							<div key={item.title}>
								<dt className="font-bold text-white">{item.title}</dt>
								<dd className="mt-1 leading-relaxed text-[#d3ceff]">{item.text}</dd>
							</div>
						))}
					</dl>
				</section>

				<details className="group mt-6 rounded-2xl border border-[#2b1f97]/15 bg-white lg:hidden print:hidden">
					<summary className={`flex min-h-12 cursor-pointer list-none items-center justify-between rounded-2xl px-4 font-bold [&::-webkit-details-marker]:hidden ${FOCUS}`}>
						Ir a un tema
						<ChevronDown aria-hidden="true" className="h-5 w-5 transition group-open:rotate-180" />
					</summary>
					<nav aria-label="Temas" className="px-1 pb-2">
						<Index sections={sections} />
					</nav>
				</details>

				<div className="mt-10 grid gap-12 lg:grid-cols-[15rem_minmax(0,1fr)]">
					<nav aria-label="Temas" className="sticky top-28 hidden max-h-[calc(100dvh-8rem)] self-start overflow-y-auto lg:block print:hidden">
						<Index sections={sections} />
					</nav>

					<div className="max-w-[44rem]">
						{sections.map(({ id, title: heading, body }) => (
							<section key={id} aria-labelledby={id} className="border-t border-[#2b1f97]/15 py-8 first:border-t-0 first:pt-0">
								{/* El chat y el buscador enlazan a estos títulos. */}
								<h2 id={id} className="scroll-mt-28 text-3xl uppercase leading-none text-[#1f2a9b] sm:text-4xl">{heading}</h2>
								<div className="mt-4 space-y-4 text-[1.05rem] leading-relaxed text-[#0e0c33]/85 [&_a]:font-bold [&_a]:text-[#2b1f97]! [&_a]:underline [&_a]:underline-offset-2 [&_h3]:pt-2 [&_h3]:text-2xl [&_h3]:leading-none [&_h3]:text-[#0e0c33] [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_strong]:text-[#0e0c33] [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6">
									{body}
								</div>
							</section>
						))}

						<aside className="mt-4 rounded-3xl bg-[#dedcff] p-6 sm:p-8 print:hidden">
							<h2 className="text-3xl uppercase leading-none text-[#1f2a9b]">¿Te quedó una duda?</h2>
							<p className="mt-3 leading-relaxed">Escríbenos y te lo explicamos. Si algo salió mal, también puedes dejar un reclamo.</p>
							<div className="mt-5 flex flex-wrap gap-3">
								<a href="mailto:admin@sobraostore.com" className={`inline-flex min-h-12 items-center gap-2 rounded-full bg-[#2b1f97] px-5 font-bold text-white! transition hover:bg-[#0e0c33] ${FOCUS}`}>
									<Mail aria-hidden="true" className="h-5 w-5" /> Escribir un correo
								</a>
								<Link href="/libro-de-reclamaciones" className={`inline-flex min-h-12 items-center gap-2 rounded-full border border-[#2b1f97]/40 bg-white px-5 font-bold text-[#2b1f97]! transition hover:border-[#2b1f97] ${FOCUS}`}>
									<BookOpenText aria-hidden="true" className="h-5 w-5" /> Libro de Reclamaciones
								</Link>
							</div>
						</aside>
					</div>
				</div>
			</main>

			<div className="print:hidden">
				<Footer />
			</div>
		</div>
	)
}
