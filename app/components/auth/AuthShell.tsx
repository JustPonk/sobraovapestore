import Image from 'next/image'
import Link from 'next/link'
import { MapPin, PackageCheck, Zap } from 'lucide-react'

import Navbar from '@/app/components/navbar/navbar'

type AuthTab = 'login' | 'register' | null

const BENEFITS = [
	{ icon: PackageCheck, title: 'Sigue tus pedidos', text: 'Mira el estado de cada compra en un solo lugar.' },
	{ icon: MapPin, title: 'Direcciones guardadas', text: 'Guarda hasta 2 direcciones y no las vuelvas a escribir.' },
	{ icon: Zap, title: 'Compra más rápido', text: 'Tus datos se completan solos en el checkout.' },
]

/**
 * Marco común de iniciar sesión, registro y recuperar contraseña: panel de marca
 * a la izquierda en escritorio y tarjeta con el formulario.
 */
export default function AuthShell({
	tab,
	title,
	subtitle,
	children,
}: {
	tab: AuthTab
	title: string
	subtitle: string
	children: React.ReactNode
}) {
	return (
		<div className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(143,104,255,0.16),transparent_30%),linear-gradient(180deg,#f9f8ff_0%,#f5f3ff_45%,#ffffff_100%)] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]">
				<Navbar />
			</div>

			<main className="px-4 pb-28 pt-32 sm:px-6 sm:pt-36 lg:pb-16 lg:pt-40">
				<div className="mx-auto grid w-full max-w-[1040px] overflow-hidden rounded-[1.75rem] bg-white shadow-[0_24px_70px_rgba(31,42,155,0.14)] ring-1 ring-indigo-100/70 lg:grid-cols-[0.95fr_1.05fr]">
					<aside className="relative hidden overflow-hidden bg-[linear-gradient(160deg,#2b37c4_0%,#1f2a9b_55%,#17207a_100%)] p-10 text-white lg:flex lg:flex-col">
						<div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
						<div className="pointer-events-none absolute -bottom-28 -left-16 h-72 w-72 rounded-full bg-[#8f68ff]/30 blur-3xl" />
						<Image src="/LOGO_SOBRAO_WHITE.png" alt="Sobrao" width={150} height={120} className="relative h-auto w-[150px] object-contain" />
						<h2 className="relative mt-8 text-5xl uppercase leading-[0.92] [font-family:var(--font-thunder),sans-serif]">
							Tu cuenta,
							<br />
							tus compras.
						</h2>
						<ul className="relative mt-8 space-y-5">
							{BENEFITS.map(({ icon: Icon, title: t, text }) => (
								<li key={t} className="flex gap-4">
									<span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-white/12 ring-1 ring-white/20">
										<Icon className="h-5 w-5" aria-hidden />
									</span>
									<span>
										<span className="block text-base font-bold">{t}</span>
										<span className="block text-sm leading-6 text-white/75">{text}</span>
									</span>
								</li>
							))}
						</ul>
						<p className="relative mt-auto pt-10 text-sm text-white/70">
							¿Dudas?{' '}
							<a href="https://wa.me/51960714471" target="_blank" rel="noreferrer" className="font-bold text-white underline underline-offset-4">
								Escríbenos por WhatsApp
							</a>
						</p>
					</aside>

					<section className="p-5 sm:p-8 lg:p-10">
						{tab ? (
							<nav aria-label="Acceso" className="grid grid-cols-2 gap-1 rounded-2xl bg-indigo-50 p-1 text-sm font-bold">
								<Link
									href="/iniciar-sesion"
									aria-current={tab === 'login' ? 'page' : undefined}
									className={`rounded-xl px-3 py-2.5 text-center transition ${
										tab === 'login' ? 'bg-white text-[#1f2a9b] shadow-sm' : 'text-slate-500 hover:text-[#1f2a9b]'
									}`}
								>
									Iniciar sesión
								</Link>
								<Link
									href="/registro"
									aria-current={tab === 'register' ? 'page' : undefined}
									className={`rounded-xl px-3 py-2.5 text-center transition ${
										tab === 'register' ? 'bg-white text-[#1f2a9b] shadow-sm' : 'text-slate-500 hover:text-[#1f2a9b]'
									}`}
								>
									Crear cuenta
								</Link>
							</nav>
						) : null}

						<h1 className="mt-6 text-[2.6rem] uppercase leading-[0.95] text-[#1f2a9b] sm:text-5xl">{title}</h1>
						<p className="mt-1.5 text-[0.95rem] leading-6 text-slate-600">{subtitle}</p>

						<div className="mt-6">{children}</div>

						<p className="mt-8 text-center text-sm">
							<Link href="/tienda" className="font-semibold text-slate-500 transition hover:text-[#1f2a9b]">
								← Volver a la tienda
							</Link>
						</p>
					</section>
				</div>
			</main>
		</div>
	)
}
