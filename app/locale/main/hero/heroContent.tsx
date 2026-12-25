'use client'

import Link from 'next/link'
import Image from 'next/image'
import { motion } from 'motion/react'

const heroHighlights = [
	{ label: 'Entrega rápida', icon: '/icons/HERO/ENTREGARAPIDA.png' },
	{ label: 'Originales', icon: '/icons/HERO/ORIGINALES.png' },
	{ label: 'Sabores top', icon: '/icons/HERO/SABORESTOP.png' },
	{ label: 'Compra segura', icon: '/icons/HERO/COMPRASEGURA.png' },
]

export const heroContentLayout = {
    // Contenedor principal del contenido del hero
    // Ajustado: px-4 (móvil) -> sm:px-6 (tablet) -> lg:px-8 (desktop) para consistencia total
    shell:
		'relative z-20 mx-auto flex min-h-[640px] max-w-[92%] flex-col justify-end px-4 pb-5 pt-28 text-center lg:min-h-[820px] lg:justify-between lg:px-8 lg:pb-6 lg:pt-28 lg:text-left',
    // Bloque superior izquierdo
    contentBlock: 'mx-auto w-full max-w-[360px] space-y-4 lg:mx-0 lg:mt-20 lg:max-w-[620px] lg:space-y-6',
    
    // Contenedor del titulo y parrafo
    textBlock: 'space-y-4 text-white',
    
    // Qué vendemos, dentro del título para que Google también lo lea
    eyebrow: 'mb-2 block text-lg uppercase leading-none tracking-[0.04em] text-[#DEDCFF] lg:mb-4 lg:text-4xl [font-family:var(--font-thunder)]',

    // Titulo principal
    title: 'inline-block text-5xl uppercase leading-[0.84] tracking-[0.02em] text-white [font-family:var(--font-thunder)] lg:max-w-[560px] lg:rounded-[10px] lg:border lg:border-white/10 lg:bg-[#2B1F97] lg:px-6 lg:pb-1 lg:pt-4 lg:text-[7.4rem] lg:shadow-[0_24px_48px_rgba(43,31,151,0.3)] lg:backdrop-blur-[3px] lg:[font-family:inherit]',
    
    // Parrafo descriptivo
    paragraph: 'mx-auto max-w-[320px] text-sm leading-5 text-white/90 lg:mx-0 lg:max-w-[520px] lg:text-xl lg:leading-6',
    
    // Fila de botones
    buttonRow: 'flex gap-3 pt-1 lg:flex-row lg:flex-wrap lg:gap-4 lg:pt-12',
    
    // Botones CTA
    primaryButton:
        'hero-cta-breathe inline-flex min-h-12 flex-1 self-center whitespace-nowrap lg:flex-none items-center justify-center rounded-[6px] bg-[#DEDCFF] px-3 py-3 text-[1.35rem] uppercase leading-none !text-[#2B1F97] shadow-[0_14px_34px_rgba(255,255,255,0.14)] transition lg:min-w-[198px] lg:w-auto lg:rounded-[10px] lg:px-7 lg:py-4 lg:text-[1.75rem] [font-family:var(--font-thunder)]',
    secondaryButton:
        'inline-flex min-h-12 flex-1 self-center whitespace-nowrap lg:flex-none items-center justify-center rounded-[6px] bg-white px-3 py-3 text-[1.35rem] uppercase leading-none !text-[#2B1F97] shadow-[0_18px_36px_rgba(43,31,151,0.4)] transition hover:-translate-y-0.5 hover:bg-white/90 lg:min-w-[198px] lg:w-auto lg:rounded-[10px] lg:bg-[#2B1F97] lg:px-7 lg:py-4 lg:text-[1.75rem] lg:!text-[#DEDCFF] lg:hover:bg-[#3a2cb9] [font-family:var(--font-thunder)]',
    
    // Banda inferior de beneficios
    highlightsGrid: 'grid grid-cols-4 gap-1 pt-5 text-white lg:gap-3 lg:pt-6',
    highlightCard:
        'flex flex-col items-center gap-1 rounded-[14px] lg:flex-row lg:justify-center lg:gap-3 lg:px-4 lg:py-4 lg:backdrop-blur-[2px]',
    highlightIcon:
        'h-10 w-10 shrink-0 object-cover lg:h-20 lg:w-16',
    highlightText: 'text-center text-base uppercase leading-none text-[#DEDCFF] lg:text-left lg:text-[1.35rem] [font-family:var(--font-thunder)]',
} as const

export default function HeroContent() {
	return (
		<div className={heroContentLayout.shell}>
			<motion.div
				initial={{ opacity: 0, y: 24 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, ease: 'easeOut' }}
				className={heroContentLayout.contentBlock}
			>
				<div className={heroContentLayout.textBlock}>
					<h1>
						<span className={heroContentLayout.eyebrow}>Vapes originales en Lima</span>{' '}
						<span className={heroContentLayout.title}>Sin vueltas.</span>
					</h1>
					<p className={heroContentLayout.paragraph}>
						Descubre vapes desechables, originales, sabores increíbles y entrega rápida en Lima.
					</p>
				</div>

				<div className={heroContentLayout.buttonRow}>
					<Link href="/tienda?filter=tienda" className={heroContentLayout.primaryButton}>
						Encuentra tu vape
					</Link>
					<Link href="/tienda?filter=promociones" className={heroContentLayout.secondaryButton}>
						Promociones
					</Link>
				</div>
			</motion.div>

			<motion.div
				initial={{ opacity: 0, y: 18 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ duration: 0.7, delay: 0.12, ease: 'easeOut' }}
				className={heroContentLayout.highlightsGrid}
			>
				{heroHighlights.map((item) => {
					return (
						<div key={item.label} className={heroContentLayout.highlightCard}>
							<Image
								src={item.icon}
								alt=""
								width={3910}
								height={2882}
								sizes="128px"
								className={heroContentLayout.highlightIcon}
							/>
							<span className={heroContentLayout.highlightText}>{item.label}</span>
						</div>
					)
				})}
			</motion.div>
		</div>
	)
}
