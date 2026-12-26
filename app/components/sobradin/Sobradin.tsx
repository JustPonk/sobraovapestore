'use client'

import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

import { isBuying, petMessage, STALLED } from './messages'
import { besideTarget } from './place'
import styles from './sobradin.module.css'
import type { Side, SobradinScene, Trick } from './sobradinScene'

export const CHAT_ID = 'sobrao-chat'

/** Mensajes en la esquina: el primero al rato de llegar y luego muy de vez en cuando. */
const FIRST_MESSAGE_MS = 6000
const NEXT_MESSAGE_MS = 50000
const MESSAGE_MS = 4200
const MAX_MESSAGES = 5
/** En la compra ofrece ayuda tras este rato sin que la persona haga nada. */
const STALLED_MS = 25000
const HELP_MS = 6500
const TRICKS: Trick[] = ['curioso', 'estrella', 'saludo', 'salto']

const isHidden = () => {
	const { dataset } = document.documentElement
	return document.hidden || 'heroVisible' in dataset || ('buyBar' in dataset && window.innerWidth < 1024)
}

interface Props {
	chatOpen: boolean
	/** Lo que el chat está señalando en la página. */
	target: HTMLElement | null
	talking: boolean
	buttonRef: RefObject<HTMLButtonElement | null>
	onOpen: () => void
}

/**
 * Sobradín, la mascota: juega en su esquina, abre el chat al tocarlo y, durante
 * la conversación, se sienta sobre el chat o camina hasta lo que se explica.
 */
export default function Sobradin({ chatOpen, target, talking, buttonRef, onOpen }: Props) {
	const pathname = usePathname()
	const buying = isBuying(pathname)
	const wrapRef = useRef<HTMLDivElement>(null)
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const sceneRef = useRef<SobradinScene | null>(null)
	const position = useRef({ x: 0, y: 0, scale: 1 })
	const said = useRef(0)
	const [live, setLive] = useState(false)
	const [message, setMessage] = useState<{ text: string; ms: number } | null>(null)
	const hideTimer = useRef(0)

	const tell = useCallback((text: string, ms: number) => {
		window.clearTimeout(hideTimer.current)
		setMessage({ text, ms })
		sceneRef.current?.play('saludo')
		hideTimer.current = window.setTimeout(() => setMessage(null), ms)
	}, [])

	// El modelo 3D se descarga cuando la página ya terminó; antes se ve su foto.
	useEffect(() => {
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
		if (calm || saving) return
		let cancelled = false
		let observer: ResizeObserver | null = null
		const timer = window.setTimeout(() => {
			import('./sobradinScene')
				.then(({ createSobradin }) => {
					const canvas = canvasRef.current
					if (cancelled || !canvas) return
					const scene = createSobradin(canvas, () => setLive(true))
					sceneRef.current = scene
					observer = new ResizeObserver(scene.resize)
					observer.observe(canvas)
				})
				// Sin 3D en este equipo, se queda la foto.
				.catch(() => undefined)
		}, 1500)
		return () => {
			cancelled = true
			window.clearTimeout(timer)
			observer?.disconnect()
			sceneRef.current?.dispose()
			sceneRef.current = null
		}
	}, [])

	useEffect(() => {
		sceneRef.current?.setTalking(talking)
	}, [talking, live])

	// En reposo: una travesura de vez en cuando, y nada mientras no se ve.
	useEffect(() => {
		if (!live) return
		let turn = 0
		let wait = 5
		const timer = window.setInterval(() => {
			const hidden = !chatOpen && isHidden()
			sceneRef.current?.setPaused(hidden || document.hidden)
			if (hidden || chatOpen || --wait > 0) return
			sceneRef.current?.play(TRICKS[turn++ % TRICKS.length])
			wait = 11 + Math.round(Math.random() * 7)
		}, 1000)
		return () => window.clearInterval(timer)
	}, [live, chatOpen])

	useEffect(() => {
		if (!live) return
		const follow = (event: PointerEvent) => {
			const box = wrapRef.current?.getBoundingClientRect()
			if (!box || event.pointerType !== 'mouse') return
			const clamp = (value: number) => Math.max(-1, Math.min(1, value))
			sceneRef.current?.look(clamp((event.clientX - box.left - box.width / 2) / 500), clamp((event.clientY - box.top - box.height / 2) / 500))
		}
		window.addEventListener('pointermove', follow, { passive: true })
		return () => window.removeEventListener('pointermove', follow)
	}, [live])

	// Mensajes cortos. Paran en cuanto la persona abre el chat.
	useEffect(() => {
		if (chatOpen || buying) return
		let next = 0
		const speak = () => {
			const verified = (() => {
				try {
					return window.localStorage.getItem('sobrao-age-verified') === 'true'
				} catch {
					return true
				}
			})()
			if (said.current >= MAX_MESSAGES) return
			if (!verified || isHidden()) {
				next = window.setTimeout(speak, 4000)
				return
			}
			tell(petMessage(pathname, said.current++), MESSAGE_MS)
			next = window.setTimeout(speak, NEXT_MESSAGE_MS)
		}
		next = window.setTimeout(speak, FIRST_MESSAGE_MS)
		return () => {
			window.clearTimeout(hideTimer.current)
			window.clearTimeout(next)
			setMessage(null)
		}
	}, [chatOpen, pathname, buying, tell])

	// En la compra ayuda a quien se detiene: una vez por paso, nunca mientras escribe.
	useEffect(() => {
		if (chatOpen || !buying) return
		const asked = new Set<string>()
		let last = Date.now()
		let leftAt = 0
		const step = () => document.querySelector<HTMLElement>('[data-compra]')?.dataset.compra
		const active = () => {
			last = Date.now()
		}
		const timer = window.setInterval(() => {
			const now = step()
			if (!now || asked.has(now) || document.hidden || Date.now() - last < STALLED_MS) return
			asked.add(now)
			tell(STALLED[now] ?? '¿Te ayudo?', HELP_MS)
		}, 1000)
		// Vuelve de la app de Yape: se le recuerda avisar que pagó.
		const back = () => {
			if (document.hidden) leftAt = Date.now()
			else {
				active()
				if (leftAt && Date.now() - leftAt > 8000 && step() === 'pagar' && !asked.has('volvió')) {
					asked.add('volvió')
					tell('¿Ya yapeaste? Toca «Ya pagué»', HELP_MS)
				}
			}
		}
		const asks = (event: Event) => tell(String((event as CustomEvent).detail), HELP_MS)
		const events = ['pointerdown', 'keydown', 'input', 'scroll'] as const
		for (const name of events) window.addEventListener(name, active, { passive: true })
		document.addEventListener('visibilitychange', back)
		window.addEventListener('sobradin-dice', asks)
		return () => {
			window.clearInterval(timer)
			window.clearTimeout(hideTimer.current)
			for (const name of events) window.removeEventListener(name, active)
			document.removeEventListener('visibilitychange', back)
			window.removeEventListener('sobradin-dice', asks)
			setMessage(null)
		}
	}, [chatOpen, buying, tell])

	// Camina entre su esquina, el chat y lo que se explica.
	useEffect(() => {
		const wrap = wrapRef.current
		if (!wrap) return
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		let frame = 0
		let last = performance.now()
		let side: Side | null = null
		sceneRef.current?.play('salto')

		const goal = (): { x: number; y: number; scale: number; side: Side | null } => {
			const chat = chatOpen ? document.getElementById(CHAT_ID)?.getBoundingClientRect() : null
			if (!chat?.width) return { x: 0, y: 0, scale: 1, side: null }
			const scale = Math.min(0.76, 92 / wrap.offsetHeight)
			const size = { width: wrap.offsetWidth * scale, height: wrap.offsetHeight * scale }
			const homeBottom = wrap.offsetTop + wrap.offsetHeight
			const view = { width: document.documentElement.clientWidth, height: window.innerHeight }
			const place = target?.isConnected ? besideTarget(target.getBoundingClientRect(), size, view, chat, /^H\d$/.test(target.tagName)) : null
			const left = place?.left ?? chat.right - size.width - 14
			const bottom = place?.bottom ?? chat.top + 5
			return { x: left - wrap.offsetLeft, y: bottom - homeBottom, scale, side: place?.side ?? (target ? 'arriba' : null) }
		}
		const move = (now: number) => {
			const to = goal()
			const at = position.current
			const ease = calm ? 1 : 1 - Math.exp((-Math.min(50, now - last) / 1000) * 7)
			last = now
			at.x += (to.x - at.x) * ease
			at.y += (to.y - at.y) * ease
			at.scale += (to.scale - at.scale) * ease
			wrap.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) scale(${at.scale.toFixed(3)})`
			if (to.side !== side) {
				side = to.side
				sceneRef.current?.point(side)
			}
			const arrived = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) < 0.5
			// Con el chat abierto sigue atento: la página y el chat se mueven.
			if (chatOpen || !arrived) frame = requestAnimationFrame(move)
			else wrap.style.transform = ''
		}
		frame = requestAnimationFrame(move)
		return () => {
			cancelAnimationFrame(frame)
			sceneRef.current?.point(null)
		}
	}, [chatOpen, target, live])

	return (
		<div ref={wrapRef} className={`${styles.pet} ${buying ? styles.small : ''}`} inert={chatOpen}>
			<div className={chatOpen ? undefined : 'floating-action'}>
				<button ref={buttonRef} type="button" onClick={onOpen} onPointerEnter={() => sceneRef.current?.play('salto')} aria-label="Sobradín, ¿te ayudo? Abrir el chat, con WhatsApp e Instagram" className={styles.button}>
					<Image src="/sobradin.webp" alt="" width={300} height={360} className={live ? 'opacity-0' : ''} />
					<canvas ref={canvasRef} aria-hidden="true" className={live ? '' : 'opacity-0'} />
				</button>
				{message && !chatOpen ? (
					<button type="button" tabIndex={-1} aria-hidden="true" onClick={onOpen} className={styles.bubble} style={{ animationDuration: `${message.ms}ms` }}>
						{message.text}
					</button>
				) : null}
			</div>
		</div>
	)
}
