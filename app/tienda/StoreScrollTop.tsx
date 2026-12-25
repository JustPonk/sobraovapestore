'use client'

import { useEffect } from 'react'

export default function StoreScrollTop() {
	useEffect(() => {
		window.scrollTo({ top: 0, left: 0, behavior: 'instant' })

		const frame = window.requestAnimationFrame(() => {
			window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
		})

		return () => window.cancelAnimationFrame(frame)
	}, [])

	return null
}
