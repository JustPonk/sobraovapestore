'use client'

import { useEffect, useRef } from 'react'

import styles from './assistant.module.css'

const GAP = 8

/** Borde que sigue a un elemento de la página, sin oscurecerla ni bloquear los clics. */
export default function Spotlight({ element }: { element: HTMLElement }) {
	const ref = useRef<HTMLDivElement>(null)

	useEffect(() => {
		let frame = 0
		const follow = () => {
			const node = ref.current
			if (!node) return
			const box = element.getBoundingClientRect()
			const left = Math.max(4, box.left - GAP)
			const top = Math.max(4, box.top - GAP)
			const right = Math.min(document.documentElement.clientWidth - 4, box.right + GAP)
			const shown = element.isConnected && box.width > 0 && box.bottom > 0 && box.top < window.innerHeight
			node.style.opacity = shown ? '1' : '0'
			node.style.transform = `translate(${left}px, ${top}px)`
			node.style.width = `${right - left}px`
			node.style.height = `${box.bottom + GAP - top}px`
			frame = requestAnimationFrame(follow)
		}
		follow()
		return () => cancelAnimationFrame(frame)
	}, [element])

	return <div ref={ref} aria-hidden="true" className={`${styles.spotlight} pointer-events-none fixed left-0 top-0 z-[72] rounded-2xl opacity-0`} />
}
