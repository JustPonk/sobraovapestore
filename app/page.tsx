import Footer from '@/app/components/footer/footer'
import Content from '@/app/locale/main/content/content'
import HomeCategorySubnav from '@/app/locale/main/HomeCategorySubnav'
import Hero from '@/app/locale/main/hero/hero'
import { getHeroDesign } from '@/app/locale/main/hero/heroData'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function Home() {
	const heroDesign = await getHeroDesign().catch(() => ({ desktopCount: 1, mobileCount: 1, slides: [] }))
	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(143,104,255,0.14),transparent_34%),linear-gradient(180deg,#f9f8ff_0%,#ffffff_42%,#f4f3ff_100%)] text-slate-900">
			<Hero design={heroDesign} />
			<HomeCategorySubnav />
			<main className="mx-auto flex w-full max-w-[1920px] flex-col gap-10 pb-12 pt-8 sm:pt-10 lg:pt-14">
				<Content />
			</main>
			<Footer />
		</div>
	)
}
