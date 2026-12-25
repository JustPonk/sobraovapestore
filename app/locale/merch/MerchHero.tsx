'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCw, X } from 'lucide-react'

import type { MerchScene } from './merchScene'

const ROUND = 'pointer-events-auto grid h-12 w-12 place-items-center rounded-full bg-white/15 text-white backdrop-blur-md transition hover:bg-white/25 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white'

export default function MerchHero({ children }: { children: React.ReactNode }) {
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const sceneRef = useRef<MerchScene | null>(null)
	const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading')
	const [inspecting, setInspecting] = useState(false)

	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return
		let cancelled = false
		let scene: MerchScene | null = null
		import('./merchScene')
			.then(({ createMerchScene }) => {
				if (cancelled) return null
				return createMerchScene(canvas, {
					reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
					onInspect: setInspecting,
					onReady: () => !cancelled && setStatus('ready'),
				})
			})
			.then((created) => {
				if (!created) return
				if (cancelled) created.dispose()
				else scene = sceneRef.current = created
			})
			.catch((error) => {
				console.error('[MerchHero]', error)
				if (!cancelled) setStatus('failed')
			})
		return () => {
			cancelled = true
			sceneRef.current = null
			scene?.dispose()
		}
	}, [])

	useEffect(() => {
		if (!inspecting) return
		const close = (event: KeyboardEvent) => event.key === 'Escape' && sceneRef.current?.close()
		window.addEventListener('keydown', close)
		return () => window.removeEventListener('keydown', close)
	}, [inspecting])

	return (
		<section className="relative isolate h-[max(44rem,100svh)] max-h-[60rem] overflow-hidden bg-[#0b0930] text-white">
			<canvas
				ref={canvasRef}
				role="img"
				aria-label="Tienda en 3D con polos de Sobrao colgados en un perchero"
				className={`absolute inset-0 h-full w-full cursor-grab touch-pan-y select-none transition-opacity duration-700 ${status === 'ready' ? 'opacity-100' : 'opacity-0'}`}
			/>
			<div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(#0e0c33_9.5rem,transparent_24rem)] lg:bg-[linear-gradient(90deg,#0e0c33_8%,rgba(14,12,51,0.72)_30%,transparent_52%)]" />
			<div className={`pointer-events-none relative z-10 px-5 pt-44 text-center transition duration-500 sm:pt-48 lg:flex lg:h-full lg:w-[42%] lg:flex-col lg:justify-center lg:pl-16 lg:pr-0 lg:pt-28 lg:text-left xl:pl-24 ${inspecting ? 'max-lg:opacity-0' : ''}`}>
				{children}
			</div>

			{status === 'ready' ? (
				<div className="pointer-events-none absolute inset-x-0 bottom-6 z-10 flex flex-col items-center gap-3 lg:left-[42%]">
					<div className="flex items-center gap-3">
						{inspecting ? (
							<>
								<button type="button" onClick={() => sceneRef.current?.turn()} className={ROUND} aria-label="Girar el polo">
									<RotateCw className="h-5 w-5" aria-hidden="true" />
								</button>
								<button type="button" onClick={() => sceneRef.current?.close()} className={ROUND} aria-label="Volver a colgarlo">
									<X className="h-5 w-5" aria-hidden="true" />
								</button>
							</>
						) : (
							<>
								<button type="button" onClick={() => sceneRef.current?.slide(-1)} className={ROUND} aria-label="Polo anterior">
									<ChevronLeft className="h-6 w-6" aria-hidden="true" />
								</button>
								<button
									type="button"
									onClick={() => sceneRef.current?.inspect()}
									className="pointer-events-auto h-12 rounded-full bg-white px-6 font-bold! text-[#1f2a9b]! transition hover:bg-[#dedcff] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-white"
								>
									Verlo de cerca
								</button>
								<button type="button" onClick={() => sceneRef.current?.slide(1)} className={ROUND} aria-label="Polo siguiente">
									<ChevronRight className="h-6 w-6" aria-hidden="true" />
								</button>
							</>
						)}
					</div>
					<p className="text-sm text-[#d3ceff]">{inspecting ? 'Arrastra para girarlo' : 'Desliza el perchero o toca un polo'}</p>
				</div>
			) : null}
			{status === 'failed' ? (
				<p className="absolute inset-x-6 bottom-16 z-10 text-center text-[#d3ceff]">Tu navegador no pudo abrir la vista 3D.</p>
			) : null}
		</section>
	)
}
