import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'

import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { storefrontFrameClass } from '@/app/locale/store/storeStyles'
import { getLooks } from '@/utils/looksData'
import { publicName } from '@/utils/reviews'
import { createAdminClient } from '@/utils/supabase/admin'
import { createClient } from '@/utils/supabase/server'

import ProfileEditor from './ProfileEditor'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
	title: 'Mi perfil',
	robots: { index: false },
	description: 'Elige el título, la foto y el marco que se ven en tus reseñas.',
}

export default async function MiPerfilPage() {
	const { data } = await (await createClient()).auth.getUser()
	if (!data.user) redirect('/iniciar-sesion')
	const userId = data.user.id
	const [looks, profile] = await Promise.all([
		getLooks([userId]),
		createAdminClient().from('profiles').select('full_name').eq('id', userId).maybeSingle(),
	])
	const look = looks.get(userId)!

	return (
		<div className="min-h-screen bg-[linear-gradient(180deg,#f9f8ff_0%,#f5f3ff_40%,#ffffff_100%)] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]">
				<Navbar />
			</div>
			<main className="pt-20 sm:pt-24">
				<section className={`${storefrontFrameClass} py-8 sm:py-12`}>
					<div className="mx-auto max-w-4xl">
						<h1 className="text-3xl font-black uppercase tracking-[0.02em] text-[#1f2a9b] sm:text-5xl">Mi perfil</h1>
						<p className="mt-2 text-sm font-medium text-slate-600">
							Así te ven los demás cuando opinas de un producto. Desbloqueas más opciones con tus compras.{' '}
							<Link href="/mis-compras" className="font-bold text-[#1f2a9b] underline underline-offset-4">
								Ver mi progreso
							</Link>
						</p>
						<ProfileEditor
							name={publicName(profile.data?.full_name as string | null)}
							spent={look.spent}
							title={look.title}
							frame={look.frame}
							picture={look.picture}
							photoUrl={look.photoUrl}
						/>
					</div>
				</section>
			</main>
			<Footer />
		</div>
	)
}
