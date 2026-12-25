'use client'

import Image from 'next/image'
import { AnimatePresence, motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { HeroSlide } from './heroData'

const fallback: HeroSlide = { position: 1, desktopBackground: '/bghero2.png', desktopItem: '/itemhero.png', mobileBackground: '/bgheromobile.png', mobileItem: '/itemHeroMobile.png' }
const fade = { duration: 0.7, ease: 'easeInOut' as const }

export default function HeroBG({ design }: { design: { desktopCount: number; mobileCount: number; slides: HeroSlide[] } }) {
	const [index, setIndex] = useState(0)
	const touchStartX = useRef<number | null>(null)
	const configuredDesktop = design.slides.filter(slide => slide.desktopBackground).slice(0, design.desktopCount)
	const configuredMobile = design.slides.filter(slide => slide.mobileBackground || slide.desktopBackground).slice(0, design.mobileCount)
	const usesCustomDesktop = configuredDesktop.length > 0
	const usesCustomMobile = configuredMobile.length > 0
	const desktopSlides = usesCustomDesktop ? configuredDesktop : [fallback]
	const mobileSlides = usesCustomMobile ? configuredMobile : [fallback]
	const totalSlides = Math.max(desktopSlides.length, mobileSlides.length)
	useEffect(() => { if (totalSlides < 2) return; const timer = window.setInterval(() => setIndex(value => (value + 1) % totalSlides), 4000); return () => window.clearInterval(timer) }, [totalSlides])
	const desktop = desktopSlides[index % desktopSlides.length]
	const mobile = mobileSlides[index % mobileSlides.length]
	const desktopIndex = index % desktopSlides.length
	const desktopItem = usesCustomDesktop ? desktop.desktopItem : fallback.desktopItem
	const mobileItem = usesCustomMobile ? (mobile.mobileItem ?? mobile.desktopItem) : fallback.mobileItem
	const mobileBackground = mobile.mobileBackground ?? mobile.desktopBackground ?? fallback.mobileBackground!
	const desktopBackground = desktop.desktopBackground ?? fallback.desktopBackground!
	const handleTouchEnd = (clientX: number) => {
		if (touchStartX.current == null) return
		const distance = clientX - touchStartX.current
		touchStartX.current = null
		if (Math.abs(distance) < 48 || totalSlides < 2) return
		setIndex(value => (value + (distance < 0 ? 1 : -1) + totalSlides) % totalSlides)
	}
	const changeDesktopSlide = (direction: -1 | 1) => {
		setIndex(value => (value + direction + desktopSlides.length) % desktopSlides.length)
	}

	return <>
		<div className="absolute inset-0 z-[15] lg:hidden" onTouchStart={(event) => { touchStartX.current = event.touches[0]?.clientX ?? null }} onTouchEnd={(event) => handleTouchEnd(event.changedTouches[0]?.clientX ?? 0)} />
		<AnimatePresence initial={false}><motion.div key={`mobile-bg-${mobile.position}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade} className="absolute inset-0 lg:hidden"><Image src={mobileBackground} alt="" fill priority sizes="100vw" className="object-cover" /></motion.div></AnimatePresence>
		<AnimatePresence initial={false}><motion.div key={`desktop-bg-${desktop.position}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade} className="absolute inset-0 hidden lg:block"><Image src={desktopBackground} alt="Sobrao hero" fill priority sizes="100vw" className="object-cover" /></motion.div></AnimatePresence>
		<AnimatePresence initial={false}>
			{mobileItem ? (
				<motion.div
					key={`mobile-item-${mobile.position}`}
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={fade}
					className="pointer-events-none absolute left-1/2 top-[34%] z-10 h-[230px] w-[165px] -translate-x-1/2 -translate-y-1/2 select-none lg:hidden"
					aria-hidden="true"
				>
					<div className="hero-item-float relative h-full w-full">
						<Image src={mobileItem} alt="" fill priority sizes="300px" className="object-contain" />
					</div>
				</motion.div>
			) : null}
		</AnimatePresence>
		<AnimatePresence initial={false}>
			{desktopItem ? (
				<motion.div
					key={`desktop-item-${desktop.position}`}
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					exit={{ opacity: 0 }}
					transition={fade}
					className="pointer-events-none absolute inset-0 z-10 hidden select-none lg:block"
					aria-hidden="true"
				>
					<div className="hero-item-float relative h-full w-full">
						<Image src={desktopItem} alt="" fill priority sizes="100vw" className="object-cover" />
					</div>
				</motion.div>
			) : null}
		</AnimatePresence>
		{desktopSlides.length > 1 ? <>
			<button type="button" aria-label="Slide anterior" onClick={() => changeDesktopSlide(-1)} className="absolute left-7 top-1/2 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center text-white/35 transition-all duration-200 hover:text-white/90 hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.72)] lg:flex"><ChevronLeft className="h-7 w-7" /></button>
			<button type="button" aria-label="Siguiente slide" onClick={() => changeDesktopSlide(1)} className="absolute right-7 top-1/2 z-30 hidden h-12 w-12 -translate-y-1/2 items-center justify-center text-white/35 transition-all duration-200 hover:text-white/90 hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.72)] lg:flex"><ChevronRight className="h-7 w-7" /></button>
			<div className="absolute inset-x-0 bottom-7 z-30 hidden justify-center gap-1.5 lg:flex">{desktopSlides.map((slide, slideIndex) => <button key={slide.position} type="button" aria-label={`Ir al slide ${slideIndex + 1}`} onClick={() => setIndex(slideIndex)} className="group h-1 w-14 overflow-hidden rounded-full bg-white/20"><motion.span key={slideIndex === desktopIndex ? `progress-${index}` : `idle-${slide.position}`} initial={{ scaleX: 0 }} animate={{ scaleX: slideIndex === desktopIndex ? 1 : 0 }} transition={{ duration: slideIndex === desktopIndex ? 4 : 0, ease: 'linear' }} className="block h-full w-full origin-left bg-white/70" /></button>)}</div>
		</> : null}
	</>
}
