'use client'

import Link from 'next/link'
import { useEffect, useState, type CSSProperties } from 'react'
import { ArrowRight, Check, Gift, Ticket, Truck, type LucideIcon } from 'lucide-react'

import { COSMETICS } from '@/utils/looks'
import { LAP_AMOUNT, REWARDS, lapProgress, type RewardTier } from '@/utils/rewards'
import styles from './ProgresoCompras.module.css'

const ICONS: Record<RewardTier, LucideIcon> = { envio: Truck, cupon: Ticket, sorpresa: Gift }
const METAS = REWARDS.map((reward) => ({ ...reward, icon: ICONS[reward.tier] }))
type Meta = (typeof METAS)[number]
/** Cuántas metas había desbloqueadas la última vez que el cliente vio la página. */
const STORAGE_KEY = 'sobrao-premios-vistos'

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

export default function ProgresoCompras({ spent: total }: { spent: number }) {
	const [listo, setListo] = useState(false) // dispara el llenado tras el primer pintado
	const [nuevaMeta, setNuevaMeta] = useState<Meta | null>(null)
	const { lap, amount: spent } = lapProgress(total)
	const shown = useCountUp(spent)

	const desbloqueadas = METAS.filter((m) => spent >= m.amount).length
	const ganadasEnTotal = lap * METAS.length + desbloqueadas
	// Siempre hay una siguiente: al llegar a la última empieza otra vuelta.
	const siguiente = METAS[desbloqueadas]
	const anterior = desbloqueadas ? METAS[desbloqueadas - 1].amount : 0
	// Anillo: avance dentro del tramo actual (de la meta anterior a la siguiente).
	const tramo = Math.max(0, Math.min(1, (spent - anterior) / (siguiente.amount - anterior)))
	const barra = Math.max(0, Math.min(100, (spent / LAP_AMOUNT) * 100))

	useEffect(() => {
		const id = requestAnimationFrame(() => setListo(true))
		// Celebrar solo las metas nuevas desde la última visita.
		let timer = 0
		try {
			const vistas = Number(localStorage.getItem(STORAGE_KEY) ?? 0)
			if (ganadasEnTotal > vistas) {
				timer = window.setTimeout(() => setNuevaMeta(METAS[(ganadasEnTotal - 1) % METAS.length]), 1300)
			}
			localStorage.setItem(STORAGE_KEY, String(ganadasEnTotal))
		} catch {
			/* almacenamiento no disponible: sin celebración */
		}
		return () => {
			cancelAnimationFrame(id)
			clearTimeout(timer)
		}
	}, [ganadasEnTotal])

	// Respaldo por si no hay animación (reducir movimiento): el aviso se va solo.
	useEffect(() => {
		if (!nuevaMeta) return
		const t = window.setTimeout(() => setNuevaMeta(null), 4500)
		return () => clearTimeout(t)
	}, [nuevaMeta])

	// Los cosméticos cuentan desde siempre: solo se ven como puntos en la primera vuelta.
	const proximoCosmetico = COSMETICS.find((c) => total < c.amount)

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
						<span className={styles.pctLabel}>{`hacia tu ${siguiente.label.toLowerCase()}`}</span>
					</div>
				</div>

				<div className={styles.body}>
					<p className={styles.kicker}>★ Tu camino Sobrao{lap ? ` · Vuelta ${lap + 1}` : ''} ★</p>
					<p className={styles.amount}>
						{pen(shown)} <span>/ {pen(LAP_AMOUNT)}</span>
					</p>
					<p className={styles.headline}>
						Te faltan <strong>{pen(siguiente.amount - spent)}</strong> para desbloquear{' '}
						<strong className={styles.pink}>{siguiente.label}</strong>
					</p>

					{/* Recorrido con las recompensas; los puntos son cosméticos del perfil */}
					<div className={styles.road}>
						<div
							className={styles.roadBar}
							role="progressbar"
							aria-label="Total acumulado de compras"
							aria-valuemin={0}
							aria-valuemax={LAP_AMOUNT}
							aria-valuenow={spent}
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
						{lap === 0
							? COSMETICS.filter((c) => !METAS.some((m) => m.amount === c.amount)).map((c) => (
									<span
										key={c.amount}
										aria-hidden="true"
										title={`${c.label} · ${pen(c.amount)}`}
										className={`${styles.dot} ${total >= c.amount ? styles.dotDone : ''}`}
										style={{ left: `${(c.amount / LAP_AMOUNT) * 100}%` }}
									/>
								))
							: null}
						{METAS.map((m) => {
							const hecha = spent >= m.amount
							const esSiguiente = m === siguiente
							const Icon = m.icon
							return (
								<div
									key={m.amount}
									className={`${styles.node} ${hecha ? styles.done : ''} ${esSiguiente ? styles.next : ''}`}
									style={{ left: `${(m.amount / LAP_AMOUNT) * 100}%` }}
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

					{proximoCosmetico ? (
						<p className={styles.cosmetic}>
							Para tu perfil: <strong>{proximoCosmetico.label}</strong> a los {pen(proximoCosmetico.amount)}
						</p>
					) : null}
					<div className="flex flex-wrap items-center gap-x-5 gap-y-3">
						<Link href="/tienda" className={styles.cta}>
							Sumar a mi progreso
							<ArrowRight className="h-4 w-4" aria-hidden="true" />
						</Link>
						<Link href="/mi-perfil" className={styles.perfil}>
							Personalizar mi perfil
						</Link>
					</div>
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
