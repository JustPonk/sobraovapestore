'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'

import { pageMetric, visitSource, type MetricEvent } from '@/utils/metrics'

let visitCounted = false
let lastPath = ''

function send(metric: MetricEvent) {
	navigator.sendBeacon?.('/api/metrics', JSON.stringify(metric))
}

/** Suma visitas anónimas por día. No usa cookies ni guarda nada en el navegador. */
export default function VisitCounter() {
	const pathname = usePathname()
	useEffect(() => {
		if (!visitCounted) {
			visitCounted = true
			const source = visitSource(document.referrer, window.location.hostname)
			if (source) send({ event: 'visit', key: source })
		}
		if (lastPath === pathname) return
		lastPath = pathname
		const metric = pageMetric(pathname)
		if (metric) send(metric)
	}, [pathname])
	return null
}
