import Image from 'next/image'
import Link from 'next/link'
import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { getPublishedTips } from '@/app/locale/tips/data'
import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'

export const dynamic = 'force-dynamic'
export default async function TipsPage() {
	const articles = await getPublishedTips().catch(() => [])
	return <div className="min-h-screen bg-[#f8f7ff] text-slate-900"><div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div><StoreCategorySubnav activeFilter="tips-sobrao" /><main className="mx-auto w-full max-w-[1920px] px-6 pb-16 pt-44 sm:px-10 sm:pt-44 lg:px-16 lg:pt-48 xl:px-24"><p className="text-sm font-bold uppercase tracking-[.2em] text-[#FF4F79]">Tips Sobrao</p><h1 className="mt-2 font-[family:var(--font-satoshi)] text-4xl font-black text-[#0E0C33] sm:text-5xl">Todo lo que quieres saber, sin vueltas.</h1><div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{articles.map(article => <Link key={article.id} href={`/tips-sobrao/${article.slug}`} className="overflow-hidden rounded-3xl bg-white shadow-[0_18px_40px_rgba(14,12,51,.1)] transition hover:-translate-y-1">{article.coverImageUrl ? <Image src={article.coverImageUrl} alt="" width={1200} height={720} className="h-52 w-full object-cover" /> : <div className="h-52 bg-[#0E0C33]" />}<div className="p-6"><h2 className="text-xl font-black text-[#0E0C33]">{article.title}</h2><p className="mt-3 text-sm leading-6 text-slate-600">{article.excerpt}</p><span className="mt-5 inline-block font-bold text-[#FF4F79]">Leer artÃ­culo â†’</span></div></Link>)}{!articles.length ? <p className="text-slate-500">Pronto encontrarÃ¡s nuevos tips Sobrao.</p> : null}</div></main><Footer /></div>
}
