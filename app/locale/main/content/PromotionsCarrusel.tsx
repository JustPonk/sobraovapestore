'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export interface PromoCarouselItem {
	id: string
	name: string
	imageSrc: string
	originalPrice: number
	currentPrice: number
	discountBadgeSrc: string
	discountLabel?: string
	href: string
}

interface PromotionsCarouselProps {
	items: PromoCarouselItem[]
	prevArrowSrc?: string
	nextArrowSrc?: string
}

/** Distancia horizontal entre tarjetas (desktop). */
const SLIDE_SPACING = 360
/**
 * Tarjetas montadas a cada lado del centro. La ±1 se ve; la ±2 espera fuera,
 * transparente, para que la que entra llegue deslizándose desde el borde y la
 * que sale se vaya del mismo modo (antes aparecían y desaparecían de golpe).
 */
const MOUNTED_RADIUS = 2
/** Mismo ritmo en desktop y móvil (igual que el hero de la tienda). */
const AUTO_MS = 5000
/** Tras tocar el carrusel en móvil, cuánto espera antes de seguir solo. */
const MOBILE_PAUSE_MS = 4000

const formatPrice = (value: number) => `S/. ${value.toFixed(2)}`
const mod = (n: number, m: number) => ((n % m) + m) % m

/** true mientras el elemento esté visible (al menos `threshold`) y la pestaña no esté oculta. */
function useActiveInViewport(ref: React.RefObject<HTMLElement | null>, threshold: number) {
	const [inView, setInView] = useState(false)
	const [tabVisible, setTabVisible] = useState(true)
	useEffect(() => {
		const el = ref.current
		if (!el) return
		const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold })
		observer.observe(el)
		const onVisibility = () => setTabVisible(!document.hidden)
		document.addEventListener('visibilitychange', onVisibility)
		return () => {
			observer.disconnect()
			document.removeEventListener('visibilitychange', onVisibility)
		}
	}, [ref, threshold])
	return inView && tabVisible
}

function PromoCard({ item, isActive }: { item: PromoCarouselItem; isActive: boolean }) {
	// Todas las tarjetas miden lo mismo: el realce de la activa lo da la escala
	// (animada), no un cambio de alto o de imagen que antes saltaba de golpe.
	return (
		<div className="relative flex min-h-[350px] w-full flex-col rounded-[1.75rem] bg-[#FF4F79] px-5 pb-5 pt-4 text-white sm:px-6 sm:pb-6 sm:pt-5 lg:min-h-[440px] lg:px-7 lg:pb-7 lg:pt-5">
			<div className="absolute -right-6 -top-9 h-20 w-20 sm:-right-7 sm:-top-10 sm:h-24 sm:w-24 lg:-right-8 lg:-top-11 lg:h-28 lg:w-28">
				<Image src={item.discountBadgeSrc} alt="Descuento" fill className="object-contain" />
				<span className="absolute inset-0 flex items-center justify-center pb-1 text-[0.7rem] font-black text-[#1f2a9b] sm:text-sm lg:text-base">
					{item.discountLabel ?? '-33%'}
				</span>
			</div>

			<div className="flex items-center justify-center pb-2 pt-3 lg:pb-3 lg:pt-4">
				<div className="relative h-48 w-36 sm:h-56 sm:w-42 lg:h-60 lg:w-46">
					<Image
						src={item.imageSrc}
						alt={item.name}
						fill
						sizes="(max-width: 1024px) 60vw, 240px"
						className={`object-contain transition-transform duration-500 ease-out ${
							isActive ? 'scale-[1.12]' : 'scale-[0.94]'
						}`}
					/>
				</div>
			</div>

			<div className="space-y-1.5 pt-1 lg:space-y-2">
				<h3 className="text-sm font-black uppercase leading-tight tracking-[0.03em] text-white sm:text-base lg:text-lg">
					{item.name}
				</h3>
				<div className="flex items-baseline gap-2">
					<span className="text-xs text-white/45 line-through sm:text-sm lg:text-base">
						{formatPrice(item.originalPrice)}
					</span>
					<span className="text-base font-black text-white sm:text-lg lg:text-xl">
						{formatPrice(item.currentPrice)}
					</span>
				</div>
			</div>

			{/* Toda la tarjeta lleva al producto, también las de los lados */}
			<Link href={item.href} tabIndex={-1} aria-hidden draggable={false} className="absolute inset-0 rounded-[1.75rem]" />

			{/* Siempre en el DOM para que no cambie el alto: aparece suave en la activa */}
			<Link
				href={item.href}
				tabIndex={isActive ? undefined : -1}
				aria-hidden={isActive ? undefined : true}
				className={`relative mt-auto block w-full rounded-full bg-white py-2 text-center text-xs font-black uppercase tracking-[0.08em] !text-[#0A0926] transition duration-300 hover:bg-white/90 sm:text-sm lg:py-2.5 lg:text-base ${
					isActive ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
				}`}
			>
				Ver promoción
			</Link>
		</div>
	)
}

function MobilePromotionsCarousel({ items }: { items: PromoCarouselItem[] }) {
	const railRef = useRef<HTMLDivElement>(null)
	const pauseUntilRef = useRef(0)
	const reduceMotion = useReducedMotion()
	const active = useActiveInViewport(railRef, 0.5)
	const itemsForLoop = [...items, ...items, ...items]

	// Empezar en la copia del medio.
	useEffect(() => {
		const rail = railRef.current
		if (rail) rail.scrollLeft = rail.scrollWidth / 3
	}, [items.length])

	// Bucle: cuando el desplazamiento termina (no antes, para no cortar la
	// animación en curso) se salta a la copia equivalente del medio.
	useEffect(() => {
		const rail = railRef.current
		if (!rail || items.length < 2) return
		let settle = 0
		const onScroll = () => {
			clearTimeout(settle)
			settle = window.setTimeout(() => {
				const third = rail.scrollWidth / 3
				if (rail.scrollLeft >= third * 2 - rail.clientWidth / 2) rail.scrollLeft -= third
				else if (rail.scrollLeft < third - rail.clientWidth / 2) rail.scrollLeft += third
			}, 140)
		}
		rail.addEventListener('scroll', onScroll, { passive: true })
		return () => {
			clearTimeout(settle)
			rail.removeEventListener('scroll', onScroll)
		}
	}, [items.length])

	// Avance automático: solo en pantalla, con la pestaña visible y sin "reducir movimiento".
	useEffect(() => {
		if (!active || reduceMotion || items.length < 2) return
		const timer = window.setInterval(() => {
			const rail = railRef.current
			if (!rail || Date.now() < pauseUntilRef.current) return
			const cards = Array.from(rail.querySelectorAll<HTMLElement>('[data-promo-mobile-card]'))
			const center = rail.scrollLeft + rail.clientWidth / 2
			const next = cards.find((card) => card.offsetLeft + card.offsetWidth / 2 > center + 10)
			if (next) rail.scrollTo({ left: next.offsetLeft + next.offsetWidth / 2 - rail.clientWidth / 2, behavior: 'smooth' })
		}, AUTO_MS)
		return () => window.clearInterval(timer)
	}, [active, reduceMotion, items.length])

	const pauseAfterInteraction = () => {
		pauseUntilRef.current = Date.now() + MOBILE_PAUSE_MS
	}

	return (
		<div
			ref={railRef}
			className="flex snap-x snap-mandatory touch-pan-x gap-4 overflow-x-auto overflow-y-visible px-1 pb-8 pt-10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
			onPointerDown={pauseAfterInteraction}
			onTouchStart={pauseAfterInteraction}
			onTouchEnd={pauseAfterInteraction}
		>
			{itemsForLoop.map((item, index) => (
				<div key={`${item.id}-mobile-${index}`} data-promo-mobile-card className="w-[78vw] max-w-[290px] shrink-0 snap-center">
					<PromoCard item={item} isActive />
				</div>
			))}
		</div>
	)
}

export default function PromotionsCarousel({ items, prevArrowSrc, nextArrowSrc }: PromotionsCarouselProps) {
	const total = items.length
	// Índice sin límites: el producto es items[mod(index)], así el bucle nunca se acaba.
	const [index, setIndex] = useState(0)
	const [hovered, setHovered] = useState(false)
	const sectionRef = useRef<HTMLElement>(null)
	const active = useActiveInViewport(sectionRef, 0.38)
	const reduceMotion = useReducedMotion()

	const goTo = useCallback((direction: 'prev' | 'next') => {
		setIndex((current) => current + (direction === 'next' ? 1 : -1))
	}, [])

	// Un temporizador por posición: cada cambio (también con las flechas) reinicia
	// la cuenta, así no hay un segundo salto justo después de un clic.
	useEffect(() => {
		if (!active || hovered || reduceMotion || total < 2) return
		const timer = window.setTimeout(() => goTo('next'), AUTO_MS)
		return () => window.clearTimeout(timer)
	}, [index, active, hovered, reduceMotion, total, goTo])

	if (total === 0) return null

	const slots: { key: number; offset: number; item: PromoCarouselItem }[] = []
	for (let offset = -MOUNTED_RADIUS; offset <= MOUNTED_RADIUS; offset++) {
		const position = index + offset
		slots.push({ key: position, offset, item: items[mod(position, total)] })
	}

	return (
		<section ref={sectionRef} className="mx-auto w-full max-w-none px-0 py-14 sm:max-w-[80rem] sm:px-5 md:px-6 lg:px-8 xl:px-10">
			<div className="flex flex-col items-center gap-1 pb-6 text-center sm:pb-8 lg:pb-14">
				<p className="text-lg font-bold text-slate-500">Las mejores ofertas</p>
				<div className="flex items-center gap-3">
					<h2 className="text-5xl font-black uppercase tracking-[0.02em] text-[#1f2a9b] [font-family:var(--font-thunder),sans-serif] sm:text-6xl lg:text-7xl">
						✦  Promociones  ✦
					</h2>
				</div>
			</div>

			<div className="mx-auto min-h-[450px] w-full max-w-[70rem] pt-1 lg:hidden">
				<MobilePromotionsCarousel items={items} />
			</div>

			<div
				className="relative mx-auto hidden h-[460px] w-full max-w-[70rem] pt-1 sm:h-[520px] lg:block lg:h-[600px]"
				onMouseEnter={() => setHovered(true)}
				onMouseLeave={() => setHovered(false)}
				// Pausa por foco solo con teclado: tras un clic en una flecha el botón
				// conserva el foco y el carrusel quedaría parado para siempre.
				onFocus={(e) => {
					if (e.target.matches(':focus-visible')) setHovered(true)
				}}
				onBlur={(e) => {
					if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setHovered(false)
				}}
			>
				<button
					type="button"
					onClick={() => goTo('prev')}
					aria-label="Promoción anterior"
					className="absolute left-[-0.5rem] top-1/2 z-20 -translate-y-1/2 rounded-full border border-slate-200 bg-white p-3 text-[#1f2a9b] shadow-[0_10px_24px_rgba(31,42,155,0.15)] transition hover:-translate-x-0.5 sm:left-[-2rem] sm:p-3.5 lg:left-[-4.5rem] lg:p-4"
				>
					{prevArrowSrc ? (
						<span className="relative block h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7">
							<Image src={prevArrowSrc} alt="Anterior" fill className="object-contain" />
						</span>
					) : (
						<ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7" />
					)}
				</button>

				<div className="relative h-full w-full">
					{slots.map(({ key, offset, item }) => {
						const distance = Math.abs(offset)
						const isActive = offset === 0
						const hidden = distance > 1
						return (
							<motion.div
								key={key}
								className={`absolute left-1/2 top-1/2 w-[250px] xl:w-[315px] ${hidden ? 'pointer-events-none' : ''}`}
								style={{ zIndex: 10 - distance * 4 }}
								aria-hidden={hidden || undefined}
								// Montada ya en su sitio: la nueva espera fuera (±2) y no cruza el centro.
								initial={false}
								animate={{
									x: `calc(-50% + ${offset * SLIDE_SPACING}px)`,
									y: '-50%',
									scale: isActive ? 1.12 : hidden ? 0.66 : 0.8,
									opacity: hidden ? 0 : 1,
								}}
								transition={
									reduceMotion
										? { duration: 0 }
										: { type: 'spring', stiffness: 210, damping: 32, mass: 0.9, opacity: { duration: 0.35 } }
								}
							>
								<PromoCard item={item} isActive={isActive} />
							</motion.div>
						)
					})}
				</div>

				<button
					type="button"
					onClick={() => goTo('next')}
					aria-label="Siguiente promoción"
					className="absolute right-[-0.5rem] top-1/2 z-20 -translate-y-1/2 rounded-full border border-slate-200 bg-white p-3 text-[#1f2a9b] shadow-[0_10px_24px_rgba(31,42,155,0.15)] transition hover:translate-x-0.5 sm:right-[-2rem] sm:p-3.5 lg:right-[-4.5rem] lg:p-4"
				>
					{nextArrowSrc ? (
						<span className="relative block h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7">
							<Image src={nextArrowSrc} alt="Siguiente" fill className="object-contain" />
						</span>
					) : (
						<ChevronRight className="h-5 w-5 sm:h-6 sm:w-6 lg:h-7 lg:w-7" />
					)}
				</button>
			</div>

			<div className="flex justify-center pt-3 sm:pt-5">
				<Link
					href="/tienda?filter=promociones"
					className="rounded-full border border-slate-200 bg-white px-10 py-3 text-sm font-bold uppercase tracking-[0.08em] text-[#1f2a9b] shadow-[0_10px_24px_rgba(31,42,155,0.1)] transition hover:-translate-y-0.5"
				>
					Ver más
				</Link>
			</div>
		</section>
	)
}
