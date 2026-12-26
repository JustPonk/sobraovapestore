import { useCallback, useEffect, useRef, type RefObject } from 'react'

const DURATION = 1900
/** En celular la escena ocupa toda la pantalla: necesita más tiempo para apreciarse. */
const TOUCH_DURATION = 2600
/** Pausa al llegar, para que entren los textos antes de poder seguir. */
const TOUCH_HOLD = 700
/** Recorrido del dedo que cuenta como deslizar. */
const SWIPE = 14

/**
 * Lleva la historia de escena en escena.
 * Un gesto = una escena, sea con el mouse, el teclado o el dedo. El recorrido
 * dura siempre lo mismo: deslizar más rápido no salta ni acelera la animación.
 * Pasada la última escena la página se desplaza con normalidad hasta el pie.
 */
export function useStoryScroll(storyRef: RefObject<HTMLElement | null>, total: number, onProgress: (progress: number) => void) {
	const goToRef = useRef<(index: number) => void>(() => {})
	const goTo = useCallback((index: number) => goToRef.current(index), [])

	useEffect(() => {
		const story = storyRef.current
		if (!story) return
		const root = document.documentElement
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
		const touch = window.matchMedia('(pointer: coarse)').matches
		const top = () => story.getBoundingClientRect().top + window.scrollY
		const step = () => story.offsetHeight / total
		const position = () => (window.scrollY - top()) / step()

		let frame = 0
		let target = -1
		let lastWheel = 0
		let lastDelta = 0
		let endedAt = 0

		const report = () => onProgress(Math.min(total - 1, Math.max(0, position())))
		const stop = () => {
			cancelAnimationFrame(frame)
			target = -1
			root.style.scrollSnapType = touch ? 'y mandatory' : ''
		}
		goToRef.current = (index) => {
			const goal = Math.min(total - 1, Math.max(0, index))
			const from = window.scrollY
			const to = Math.round(top() + goal * step())
			cancelAnimationFrame(frame)
			if (still) {
				window.scrollTo({ top: to, behavior: 'instant' })
				return
			}
			// El encaje del navegador pelearía con el recorrido.
			root.style.scrollSnapType = 'none'
			target = goal
			const start = performance.now()
			const duration = (touch ? TOUCH_DURATION : DURATION) * Math.min(1.8, Math.max(1, Math.sqrt(Math.abs(to - from) / step())))
			const run = (now: number) => {
				const t = Math.min(1, (now - start) / duration)
				const ease = (1 - Math.cos(Math.PI * t)) / 2
				window.scrollTo({ top: from + (to - from) * ease, behavior: 'instant' })
				if (t < 1) frame = requestAnimationFrame(run)
				else {
					stop()
					endedAt = performance.now()
				}
			}
			frame = requestAnimationFrame(run)
		}

		/** Siguiente escena en esa dirección, o null si toca el desplazamiento normal. */
		const nextFrom = (direction: 1 | -1) => {
			const now = position()
			if (now > total - 1 + 0.02) return direction < 0 && now - (total - 1) < 0.25 ? total - 1 : null
			const next = direction > 0 ? Math.floor(now + 0.02) + 1 : Math.ceil(now - 0.02) - 1
			return next < 0 || next > total - 1 ? null : next
		}

		const onWheel = (event: WheelEvent) => {
			if (event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX) || !event.deltaY) return
			const now = performance.now()
			const size = Math.abs(event.deltaY)
			// Un panel táctil sigue mandando eventos cada vez más chicos: son el mismo gesto.
			const sameGesture = now - lastWheel < 140 && size <= lastDelta * 1.15 && now - endedAt < 500
			lastWheel = now
			lastDelta = size
			if (target >= 0) {
				event.preventDefault()
				return
			}
			const next = nextFrom(event.deltaY > 0 ? 1 : -1)
			if (next === null && !sameGesture) return
			event.preventDefault()
			if (next !== null && !sameGesture) goToRef.current(next)
		}
		const onKey = (event: KeyboardEvent) => {
			if (event.altKey || event.ctrlKey || event.metaKey || event.defaultPrevented) return
			if ((event.target as HTMLElement).closest('input, textarea, select, button, a, [role=dialog]')) return
			const down = event.key === 'ArrowDown' || event.key === 'PageDown' || (event.key === ' ' && !event.shiftKey)
			const up = event.key === 'ArrowUp' || event.key === 'PageUp' || (event.key === ' ' && event.shiftKey)
			if (!down && !up) return
			if (target >= 0) {
				event.preventDefault()
				return
			}
			const next = nextFrom(down ? 1 : -1)
			if (next === null) return
			event.preventDefault()
			goToRef.current(next)
		}
		let fromY = 0
		/** Qué hace el deslizamiento en curso: aún nada, mover la historia o el desplazamiento normal. */
		let gesture: 'nueva' | 'historia' | 'normal' = 'nueva'
		const onTouchStart = (event: TouchEvent) => {
			fromY = event.touches[0].clientY
			gesture = event.touches.length > 1 ? 'normal' : 'nueva'
		}
		const onTouchMove = (event: TouchEvent) => {
			if (gesture === 'normal' || !event.cancelable) return
			const moved = fromY - event.touches[0].clientY
			if (gesture === 'nueva' && target < 0 && performance.now() - endedAt > TOUCH_HOLD) {
				if (!moved) return
				const next = nextFrom(moved > 0 ? 1 : -1)
				if (next === null) {
					gesture = 'normal'
					return
				}
				if (Math.abs(moved) >= SWIPE) {
					gesture = 'historia'
					goToRef.current(next)
				}
			} else gesture = 'historia'
			event.preventDefault()
		}

		stop()
		report()
		window.addEventListener('scroll', report, { passive: true })
		window.addEventListener('resize', report)
		if (!still) {
			window.addEventListener('wheel', onWheel, { passive: false })
			window.addEventListener('keydown', onKey)
			story.addEventListener('touchstart', onTouchStart, { passive: true })
			story.addEventListener('touchmove', onTouchMove, { passive: false })
		}
		return () => {
			stop()
			root.style.scrollSnapType = ''
			window.removeEventListener('scroll', report)
			window.removeEventListener('resize', report)
			window.removeEventListener('wheel', onWheel)
			window.removeEventListener('keydown', onKey)
			story.removeEventListener('touchstart', onTouchStart)
			story.removeEventListener('touchmove', onTouchMove)
		}
	}, [storyRef, total, onProgress])

	return goTo
}
