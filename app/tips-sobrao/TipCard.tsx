import Image from 'next/image'
import Link from 'next/link'

import type { TipArticle } from '@/app/locale/tips/data'

export function tipDate(tip: TipArticle): string {
	if (tip.isDraft || !tip.publishedAt) return 'Borrador, solo lo ves tú'
	return new Date(tip.publishedAt).toLocaleDateString('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' })
}

export default function TipCard({ tip, featured = false }: { tip: TipArticle; featured?: boolean }) {
	return (
		<article
			className={`group relative flex h-full flex-col overflow-hidden rounded-2xl bg-[#2b1f97] text-white transition hover:shadow-[0_22px_44px_rgba(43,31,151,0.32)] has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-[#FF4F79] ${
				featured ? 'lg:grid lg:grid-cols-[1.25fr_1fr] lg:items-center' : ''
			}`}
		>
			<div className="relative aspect-video overflow-hidden bg-[#0E0C33]">
				{tip.coverImageUrl ? (
					<Image
						src={tip.coverImageUrl}
						alt=""
						fill
						sizes={featured ? '(max-width: 1023px) 100vw, 700px' : '(max-width: 767px) 100vw, 620px'}
						className="object-cover transition duration-500 group-hover:scale-[1.03] motion-reduce:transition-none"
					/>
				) : null}
			</div>
			<div className={`flex flex-1 flex-col p-5 sm:p-7 ${featured ? 'lg:p-10' : ''}`}>
				<h2 className={`uppercase leading-[0.95] text-balance ${featured ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl'}`}>
					<Link href={`/tips-sobrao/${tip.slug}`} className="text-white! outline-none after:absolute after:inset-0">{tip.title}</Link>
				</h2>
				<p className="mt-3 leading-relaxed text-[#d3ceff]">{tip.excerpt}</p>
				<p className="mt-auto pt-5 text-sm text-[#bcb5f5]">{tipDate(tip)}, {tip.readingMinutes} min de lectura</p>
			</div>
		</article>
	)
}
