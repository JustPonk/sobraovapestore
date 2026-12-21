'use client'

import Link from 'next/link'
import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowRight, Check, Gift, Ticket, Truck, type LucideIcon } from 'lucide-react'

import styles from './ProgresoCompras.module.css'

type Meta = { amount: number; label: string; icon: LucideIcon }

const META_FINAL = 350
const METAS: Meta[] = [
	{ amount: 175, label: 'Envío gratis', icon: Truck },
	{ amount: 262.5, label: 'Cupón', icon: Ticket },
	{ amount: 350, label: 'Sorpresa', icon: Gift },
]
/** Cuántas metas había desbloqueadas la última vez que el cliente vio la página. */
const STORAGE_KEY = 'sobrao-metas-vistas'

const pen = (n: number) =>
	new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(n)

/** Cuenta de 0 al valor (easeOutCubic). Sin animación si el usuario pide menos movimiento. */
function useCountUp(target: number, ms = 1400) {
	const [value, setValue] = useState(0)
	useEffect(() => {
		const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : ms
		let raf = 0
		const t0 = performance.now()
		const step = (now: number) => {
			const p = dur ? Math.min(1, (now - t0) / dur) : 1
			setValue(target * (1 - Math.pow(1 - p, 3)))
			if (p < 1) raf = requestAnimationFrame(step)
		}
		raf = requestAnimationFrame(step)
		return () => cancelAnimationFrame(raf)
	}, [target, ms])
	return value
}

export default function ProgresoCompras({ spent }: { spent: number }) {
	const [listo, setListo] = useState(false) // dispara el llenado tras el primer pintado
	const [nuevaMeta, setNuevaMeta] = useState<Meta | null>(null)
	const shown = useCountUp(spent)

	const desbloqueadas = METAS.filter((m) => spent >= m.amount).length
	const siguiente = METAS[desbloqueadas] ?? null
	const anterior = desbloqueadas ? METAS[desbloqueadas - 1].amount : 0
	// Anillo: avance dentro del tramo actual (de la meta anterior a la siguiente).
	const tramo = siguiente ? Math.max(0, Math.min(1, (spent - anterior) / (siguiente.amount - anterior))) : 1
	const barra = Math.max(0, Math.min(100, (spent / META_FINAL) * 100))

	useEffect(() => {
		const id = requestAnimationFrame(() => setListo(true))
		// Celebrar solo las metas nuevas desde la última visita.
		let timer = 0
		try {
			const vistas = Number(localStorage.getItem(STORAGE_KEY) ?? 0)
			if (desbloqueadas > vistas) {
				timer = window.setTimeout(() => setNuevaMeta(METAS[desbloqueadas - 1]), 1300)
			}
			localStorage.setItem(STORAGE_KEY, String(desbloqueadas))
		} catch {
			/* almacenamiento no disponible: sin celebración */
		}
		return () => {
			cancelAnimationFrame(id)
			clearTimeout(timer)
		}
	}, [desbloqueadas])

	// Respaldo por si no hay animación (reducir movimiento): el aviso se va solo.
	useEffect(() => {
		if (!nuevaMeta) return
		const t = window.setTimeout(() => setNuevaMeta(null), 4500)
		return () => clearTimeout(t)
	}, [nuevaMeta])

	const R = 52
	const C = 2 * Math.PI * R

	return (
		<section aria-label="Metas de compras" className={styles.card}>
			<div className={styles.layout}>
				{/* Anillo: progreso hacia la siguiente recompensa */}
				<div className={styles.gauge}>
					<span className={styles.spark} aria-hidden="true" />
					<svg viewBox="0 0 120 120" className={styles.ringSvg} aria-hidden="true">
						<defs>
							<linearGradient id="prog-grad" x1="0" y1="0" x2="1" y2="1">
								<stop offset="0" stopColor="#ff4f79" />
								<stop offset="1" stopColor="#ffffff" />
							</linearGradient>
						</defs>
						<circle cx="60" cy="60" r={R} className={styles.track} />
						<circle
							cx="60"
							cy="60"
							r={R}
							className={styles.fill}
							stroke="url(#prog-grad)"
							strokeDasharray={C}
							strokeDashoffset={listo ? C * (1 - tramo) : C}
						/>
					</svg>
					<div className={styles.gaugeText}>
						<span className={styles.pct}>{Math.round(tramo * 100)}%</span>
						<span className={styles.pctLabel}>{siguiente ? `hacia tu ${siguiente.label.toLowerCase()}` : 'completado'}</span>
					</div>
				</div>

				<div className={styles.body}>
					<p className={styles.kicker}>★ Tu camino Sobrao ★</p>
					<p className={styles.amount}>
						{pen(shown)} <span>/ {pen(META_FINAL)}</span>
					</p>
					<p className={styles.headline}>
						{siguiente ? (
							<>
								Te faltan <strong>{pen(siguiente.amount - spent)}</strong> para desbloquear{' '}
								<strong className={styles.pink}>{siguiente.label}</strong>
							</>
						) : (
							<>¡Desbloqueaste todas las recompensas! Eres leyenda Sobrao.</>
						)}
					</p>

					{/* Recorrido con las tres recompensas */}
					<div className={styles.road}>
						<div
							className={styles.roadBar}
							role="progressbar"
							aria-label="Total acumulado de compras"
							aria-valuemin={0}
							aria-valuemax={META_FINAL}
							aria-valuenow={Math.min(spent, META_FINAL)}
						>
							<div className={styles.roadFill} style={{ width: `${listo ? barra : 0}%` }}>
								<span className={styles.shimmer} />
								{/* punta de la barra: brilla y suelta humo */}
								<span className={styles.head} aria-hidden="true">
									{[0, 1, 2, 3, 4].map((i) => (
										<span key={i} className={styles.puff} style={{ '--i': i } as CSSProperties} />
									))}
								</span>
							</div>
						</div>
						{METAS.map((m) => {
							const hecha = spent >= m.amount
							const esSiguiente = m === siguiente
							const Icon = m.icon
							return (
								<div
									key={m.amount}
									className={`${styles.node} ${hecha ? styles.done : ''} ${esSiguiente ? styles.next : ''}`}
									style={{ left: `${(m.amount / META_FINAL) * 100}%` }}
								>
									<span className={styles.nodeIcon}>
										{hecha ? <Check className="h-4 w-4" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
									</span>
									<span className={styles.nodeLabel}>
										{m.label}
										<small>{pen(m.amount)}</small>
										<span className="sr-only">{hecha ? ' (desbloqueado)' : ' (bloqueado)'}</span>
									</span>
								</div>
							)
						})}
					</div>

					{siguiente ? (
						<Link href="/tienda" className={styles.cta}>
							Sumar a mi progreso
							<ArrowRight className="h-4 w-4" aria-hidden="true" />
						</Link>
					) : null}
				</div>
			</div>

			{nuevaMeta ? (
				<div
					className={styles.celebrate}
					role="status"
					onAnimationEnd={(e) => {
						if (e.target === e.currentTarget) setNuevaMeta(null)
					}}
				>
					<span className={styles.burst} aria-hidden="true">
						{Array.from({ length: 12 }, (_, i) => (
							<i key={i} style={{ '--a': `${i * 30}deg` } as CSSProperties} />
						))}
					</span>
					<nuevaMeta.icon className="h-5 w-5" aria-hidden="true" />
					¡Desbloqueaste {nuevaMeta.label}!
				</div>
			) : null}
		</section>
	)
}
