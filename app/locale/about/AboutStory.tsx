'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'

import styles from './about.module.css'
import type { DeviceScene } from './deviceScene'
import type { StoryProduct } from './storefront'
import { STORY, SYSTEM_PARTS } from './story'
import { useStoryScroll } from './useStoryScroll'

const WHATSAPP = 'https://wa.me/51960714471'
const LAST = STORY.length - 1

function channels(hex: string) {
	return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
}

function backgroundAt(progress: number) {
	const i = Math.min(LAST - 1, Math.floor(progress))
	const t = Math.min(1, Math.max(0, (progress - i - 0.25) / 0.5))
	const [from, to] = [channels(STORY[i].background), channels(STORY[i + 1].background)]
	return `rgb(${from.map((value, c) => Math.round(value + (to[c] - value) * t)).join(' ')})`
}

/** Cada palabra entra por su cuenta, una detrás de otra. */
function Words({ text }: { text: string }) {
	let order = 0
	return text.split('\n').map((line, i) => (
		<span key={i} className="block">
			{line.split(' ').map((word, j) => (
				<span key={j}>
					{j ? ' ' : ''}
					<span className={styles.word} style={{ '--i': order++ } as CSSProperties}>{word}</span>
				</span>
			))}
		</span>
	))
}

export default function AboutStory({ products }: { products: StoryProduct[] }) {
	const storyRef = useRef<HTMLElement>(null)
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const textRefs = useRef<Array<HTMLDivElement | null>>([])
	const labelRefs = useRef<Array<HTMLSpanElement | null>>([])
	const chipsRef = useRef<HTMLDivElement>(null)
	const routeRef = useRef<SVGSVGElement>(null)
	const progressRef = useRef(0)
	const [active, setActive] = useState(0)
	const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')

	const onProgress = useCallback((progress: number) => {
		progressRef.current = progress
		if (storyRef.current) storyRef.current.style.backgroundColor = backgroundAt(progress)
		textRefs.current.forEach((text, i) => {
			if (!text) return
			const visible = Math.min(1, Math.max(0, 1.1 - Math.abs(progress - i) * 2.8))
			text.style.opacity = `${visible}`
			// Un texto apagado no debe recibir clics.
			text.style.pointerEvents = visible > 0.5 ? '' : 'none'
		})
		// Salen de la «S» al llegar a su escena y vuelven a ella apenas se deja.
		chipsRef.current?.toggleAttribute('data-on', Math.abs(progress - 2) < 0.12)
		setActive(Math.round(progress))
	}, [])
	const goTo = useStoryScroll(storyRef, STORY.length, onProgress)

	useEffect(() => {
		const canvas = canvasRef.current
		const svg = routeRef.current
		if (!canvas || !svg) return
		const [line, lit] = svg.querySelectorAll('path')
		const route = { root: svg, line, lit, pulse: svg.querySelector('circle')! }
		let cancelled = false
		let scene: DeviceScene | null = null
		import('./deviceScene')
			.then(({ createDeviceScene }) =>
				cancelled
					? null
					: createDeviceScene(canvas, {
							reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
							products,
							getProgress: () => progressRef.current,
							texts: textRefs.current,
							labels: labelRefs.current,
							route,
							onReady: () => !cancelled && setStatus('ready'),
						})
			)
			.then((created) => {
				if (cancelled) created?.dispose()
				else scene = created
			})
			.catch((error) => {
				console.error('[AboutStory]', error)
				if (!cancelled) setStatus('failed')
			})
		return () => {
			cancelled = true
			scene?.dispose()
		}
	}, [products])

	// Los botones flotantes se ocultan mientras dura la historia: taparían el texto en celular.
	useEffect(() => {
		const story = storyRef.current
		if (!story) return
		const root = document.documentElement
		const observer = new IntersectionObserver(([entry]) => {
			if (entry.isIntersecting) root.dataset.heroVisible = ''
			else delete root.dataset.heroVisible
		})
		observer.observe(story)
		return () => {
			observer.disconnect()
			delete root.dataset.heroVisible
		}
	}, [])

	const light = STORY[active].light

	return (
		<section ref={storyRef} aria-label="La historia de Sobrao" className="relative" style={{ backgroundColor: STORY[0].background }}>
			<div className="pointer-events-none sticky top-0 z-0 h-svh overflow-hidden">
				<canvas ref={canvasRef} aria-hidden="true" className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`} />
				{status === 'failed' ? (
					<Image src="/itemHeroMobile.png" alt="" width={900} height={900} className="absolute right-0 top-28 h-[45%] w-auto object-contain lg:h-[75%]" />
				) : null}
				<div aria-hidden="true" ref={chipsRef} className={styles.chips}>
					<span className={styles.chip}>Precio a la vista</span>
					<span className={styles.chip}><i />En stock</span>
					<span className={styles.chip}>¿Me ayudas a elegir?</span>
					<span className={styles.chip}>Claro, dime qué buscas</span>
				</div>
				<svg ref={routeRef} aria-hidden="true" className={styles.route}>
					<path />
					<path pathLength={1} />
					<circle r="7" />
				</svg>
				<div aria-hidden="true">
					{SYSTEM_PARTS.map(({ part, label }, i) => (
						<span key={part} ref={(node) => { labelRefs.current[i] = node }} className="absolute left-0 top-0 opacity-0">
							<span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-white bg-[#ff4f79]" />
							<span className={`${styles.pill} absolute top-2 whitespace-nowrap rounded-full px-3 py-1 text-sm font-bold lg:text-base`}>{label}</span>
						</span>
					))}
				</div>
			</div>

			<div className="relative z-10 -mt-[100svh]">
				{STORY.map((scene, i) => {
					const Title = i === 0 ? 'h1' : 'h2'
					return (
						<div key={scene.id} id={scene.id} className="relative flex h-svh snap-start snap-always items-end px-5 pb-8 sm:px-10 lg:items-center lg:px-16 lg:pb-0 lg:pt-28 xl:px-24">
							<div
								ref={(node) => { textRefs.current[i] = node }}
								data-on={i === active ? '' : undefined}
								className={`${styles.scene} w-full max-w-xl lg:max-w-[42%] ${scene.light ? 'text-[#0e0c33]' : 'text-white'}`}
								style={i ? { opacity: 0 } : undefined}
							>
								<Title className="text-[clamp(3.25rem,14vw,5rem)] uppercase leading-[0.88] text-balance lg:text-[clamp(4.5rem,6.6vw,8.5rem)]"><Words text={scene.title} /></Title>
								<p className={`${styles.after} mt-4 max-w-md text-lg leading-relaxed lg:mt-6 lg:text-xl ${scene.light ? '' : 'text-[#d3ceff]'}`}>{scene.text}</p>
								{i === 0 ? (
									<button type="button" onClick={() => goTo(1)} className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-bold! text-[#1f2a9b]! transition hover:bg-[#dedcff] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white">
										Ver por dentro
										<ChevronDown className="h-5 w-5" aria-hidden="true" />
									</button>
								) : null}
								{i === LAST ? (
									<div className="mt-6 flex flex-wrap gap-3">
										<Link href="/tienda" className="inline-flex h-14 items-center rounded-full bg-[#0e0c33] px-7 text-lg font-bold text-white! transition hover:bg-[#1f2a9b] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#0e0c33]">Ver la tienda</Link>
										<a href={WHATSAPP} target="_blank" rel="noreferrer" className="inline-flex h-14 items-center rounded-full border-2 border-[#0e0c33] px-7 text-lg font-bold text-[#0e0c33]! transition hover:bg-[#0e0c33]/10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#0e0c33]">Escribirnos</a>
									</div>
								) : null}
								{i === 0 || i === 4 || i === LAST ? (
									<p className={`mt-5 max-w-md text-sm leading-relaxed ${scene.light ? '' : 'text-[#b9b3e6]'}`}>
										Prohibida su venta a menores de 18 años. Este producto contiene nicotina.
									</p>
								) : null}
							</div>
						</div>
					)
				})}
			</div>

			<nav aria-label="Escenas" className="pointer-events-none absolute inset-y-0 right-0 z-20">
				<ol className={`pointer-events-auto sticky top-1/2 mr-1 flex -translate-y-1/2 flex-col rounded-full transition-colors duration-300 lg:mr-5 ${light ? 'bg-white/30 lg:bg-white/45' : 'bg-[#0e0c33]/25 lg:bg-[#0e0c33]/45'}`}>
					{STORY.map((scene, i) => (
						<li key={scene.id}>
							<button type="button" onClick={() => goTo(i)} aria-label={scene.name} aria-current={i === active ? 'step' : undefined} className="group grid h-9 w-9 place-items-center focus-visible:outline-2 focus-visible:outline-current">
								<span className={`block w-2 rounded-full transition-all duration-300 ${light ? 'bg-[#0e0c33]' : 'bg-white'} ${i === active ? 'h-7' : 'h-2 opacity-50 group-hover:opacity-100'}`} />
							</button>
						</li>
					))}
				</ol>
			</nav>
		</section>
	)
}
