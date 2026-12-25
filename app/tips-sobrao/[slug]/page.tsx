import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { getPublishedTip } from '@/app/locale/tips/data'
import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'
import { describe, isPlaceholder, pageMetadata } from '@/utils/seo'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
	const article = await getPublishedTip((await params).slug).catch(() => null)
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

export default async function TipArticlePage({ params }: { params: Promise<{ slug: string }> }) {
	const article = await getPublishedTip((await params).slug).catch(() => null)
	if (!article) notFound()
	return <div className="min-h-screen bg-[#f8f7ff] text-slate-900"><div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div><StoreCategorySubnav activeFilter="tips-sobrao" /><main className="mx-auto w-full max-w-[1920px] px-6 pb-16 pt-44 sm:px-10 sm:pt-44 lg:px-16 lg:pt-48 xl:px-24"><div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_19rem]"><article>{article.coverImageUrl ? <Image src={article.coverImageUrl} alt="" width={1600} height={900} priority className="h-auto w-full rounded-3xl object-cover" /> : null}<h1 className="mt-8 text-4xl font-black leading-tight text-[#0E0C33] sm:text-6xl">{article.title}</h1><p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">{article.excerpt}</p><div className="mt-10 space-y-10">{article.content.map((block, index) => <section key={`${block.heading}-${index}`} id={`punto-${index}`} className="scroll-mt-32"><h2 className="text-2xl font-black text-[#0E0C33]">{block.heading}</h2><p className="mt-3 whitespace-pre-line text-base leading-8 text-slate-700">{block.body}</p></section>)}</div></article><aside className="h-fit rounded-2xl border border-[#DEDCFF] bg-white p-5 lg:sticky lg:top-28"><p className="text-xs font-black uppercase tracking-[.16em] text-[#0E0C33]">En este artículo</p><ol className="mt-4 space-y-3 text-sm text-slate-600">{article.content.map((block, index) => <li key={`${block.heading}-${index}`}><a href={`#punto-${index}`} className="hover:text-[#FF4F79]">{block.heading || `Punto ${index + 1}`}</a></li>)}</ol><a href="https://wa.me/51960714471" className="mt-6 block rounded-xl bg-[#25D366] px-4 py-3 text-center text-sm font-bold text-white">Habla con Sobrao</a></aside></div></main><Footer /></div>
}
