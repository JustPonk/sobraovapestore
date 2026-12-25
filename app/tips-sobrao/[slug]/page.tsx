import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'
import { getPublishedTip, getPublishedTips } from '@/app/locale/tips/data'
import { describe, isPlaceholder, pageMetadata } from '@/utils/seo'

import ArticleBody from '../ArticleBody'
import TipCard, { tipDate } from '../TipCard'

export const dynamic = 'force-dynamic'

interface TipPageProps {
	params: Promise<{ slug: string }>
}

const loadTip = cache((slug: string) => getPublishedTip(slug).catch(() => null))

export async function generateMetadata({ params }: TipPageProps): Promise<Metadata> {
	const article = await loadTip((await params).slug)
	if (!article) return { title: 'Artículo no encontrado', robots: { index: false } }
	return {
		...pageMetadata({
			title: article.title,
			description: describe(article.excerpt, `${article.title}: consejos de Sobrao Vape Store.`),
			path: `/tips-sobrao/${encodeURIComponent(article.slug)}`,
			image: article.coverImageUrl,
			type: 'article',
		}),
		...(isPlaceholder(article.title, article.excerpt) ? { robots: { index: false } } : {}),
	}
}

export default async function TipArticlePage({ params }: TipPageProps) {
	const { slug } = await params
	const [article, tips] = await Promise.all([loadTip(slug), getPublishedTips().catch(() => [])])
	if (!article) notFound()

	const others = tips.filter((tip) => tip.id !== article.id).slice(0, 2)
	const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com').replace(/\/$/, '')
	const url = `${siteUrl}/tips-sobrao/${encodeURIComponent(article.slug)}`
	const organization = { '@type': 'Organization', '@id': 'https://sobraostore.com/#organization', name: 'Sobrao Vape Store', url: siteUrl }
	const structuredData = {
		'@context': 'https://schema.org',
		'@graph': [
			{
				'@type': 'Article',
				headline: article.title,
				description: article.excerpt,
				image: article.coverImageUrl ? [article.coverImageUrl] : undefined,
				datePublished: article.publishedAt ?? undefined,
				dateModified: article.updatedAt ?? article.publishedAt ?? undefined,
				inLanguage: 'es-PE',
				mainEntityOfPage: url,
				author: organization,
				publisher: organization,
			},
			{
				'@type': 'BreadcrumbList',
				itemListElement: [
					{ '@type': 'ListItem', position: 1, name: 'Tips Sobrao', item: `${siteUrl}/tips-sobrao` },
					{ '@type': 'ListItem', position: 2, name: article.title, item: url },
				],
			},
		],
	}
	const contents = (
		<ol className="mt-3 space-y-1">
			{article.content.map((block, index) => (
				<li key={index}>
					<a href={`#punto-${index}`} className="block py-1.5 leading-snug text-slate-700! transition hover:text-[#1f2a9b]!">{block.heading || `Punto ${index + 1}`}</a>
				</li>
			))}
		</ol>
	)

	return (
		<div className="min-h-screen bg-[#f8f7ff] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div>
			<StoreCategorySubnav activeFilter="tips-sobrao" showTips={tips.length > 0} seamless />
			<script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} />
			<main>
				<header className="bg-[#0E0C33] px-4 pb-32 pt-44 text-white sm:px-6 sm:pb-44 lg:pt-52">
					<div className="mx-auto max-w-4xl text-center">
						<Link href="/tips-sobrao" className="inline-flex min-h-11 items-center font-bold text-[#c9c3ff]! hover:text-white!">← Todas las guías</Link>
						<h1 className="mt-2 text-5xl uppercase leading-[0.92] text-balance sm:text-6xl lg:text-7xl">{article.title}</h1>
						<p className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-[#d3ceff]">{article.excerpt}</p>
						<p className="mt-4 text-sm text-[#bcb5f5]">{tipDate(article)}, {article.readingMinutes} min de lectura</p>
					</div>
				</header>
				<div className="mx-auto max-w-5xl px-4 sm:px-6">
					{article.coverImageUrl ? (
						<Image src={article.coverImageUrl} alt="" width={1600} height={900} loading="eager" fetchPriority="high" sizes="(max-width: 1023px) 100vw, 976px" className="-mt-24 aspect-video w-full rounded-2xl object-cover sm:-mt-36" />
					) : null}
					<div className="grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-14 lg:py-14">
						<details className="rounded-xl bg-[#ece7ff] px-5 py-4 lg:hidden">
							<summary className="cursor-pointer font-bold text-[#1f2a9b]">En esta guía</summary>
							{contents}
						</details>
						<article className="max-w-[42rem] space-y-10">
							{article.content.map((block, index) => (
								<section key={index} id={`punto-${index}`} className="scroll-mt-40">
									{block.heading ? <h2 className="text-3xl leading-none text-balance text-[#1f2a9b] sm:text-4xl">{block.heading}</h2> : null}
									<ArticleBody body={block.body} />
								</section>
							))}
							<p className="border-t border-[#1f2a9b]/15 pt-6 text-sm leading-relaxed text-slate-600">
								Los vapes contienen nicotina, una sustancia adictiva. Contenido informativo para mayores de 18 años.
							</p>
						</article>
						<aside className="hidden lg:block">
							<nav aria-label="En esta guía" className="sticky top-40 text-[0.95rem]">
								<p className="font-bold text-[#1f2a9b]">En esta guía</p>
								{contents}
							</nav>
						</aside>
					</div>
				</div>
				{others.length ? (
					<section aria-labelledby="otras-guias" className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
						<h2 id="otras-guias" className="mb-6 text-4xl uppercase leading-none text-[#1f2a9b] sm:text-5xl">Sigue leyendo</h2>
						<div className="grid gap-5 md:grid-cols-2">{others.map((tip) => <TipCard key={tip.id} tip={tip} />)}</div>
					</section>
				) : null}
			</main>
			<Footer />
		</div>
	)
}
