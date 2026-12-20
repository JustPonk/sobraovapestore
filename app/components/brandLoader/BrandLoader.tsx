import Image from 'next/image'
import type { CSSProperties } from 'react'

import styles from './BrandLoader.module.css'

// Bocanadas de humo: tamaño, duración, retraso y deriva horizontal (inicio → fin).
const PUFFS = [
	{ s: 150, d: 3.2, delay: 0, x0: -30, x1: -90 },
	{ s: 120, d: 2.8, delay: 0.6, x0: 20, x1: 80 },
	{ s: 180, d: 3.6, delay: 1.2, x0: -10, x1: 30 },
	{ s: 110, d: 2.6, delay: 1.8, x0: 40, x1: 120 },
	{ s: 140, d: 3.4, delay: 2.4, x0: -50, x1: -130 },
]

/** Pantalla de carga de marca, para los `loading.tsx` de las rutas. */
export default function BrandLoader({ label = 'Cargando' }: { label?: string }) {
	return (
		<div className={styles.screen} role="status" aria-live="polite" aria-label={`${label}…`}>
			<div className={styles.smoke} aria-hidden="true">
				{PUFFS.map((p, i) => (
					<span
						key={i}
						className={styles.puff}
						style={
							{
								'--s': `${p.s}px`,
								'--d': `${p.d}s`,
								'--delay': `${p.delay}s`,
								'--x0': `${p.x0}px`,
								'--x1': `${p.x1}px`,
							} as CSSProperties
						}
					/>
				))}
			</div>

			<div className={styles.center}>
				<div className={styles.logoWrap}>
					<span className={styles.glow} aria-hidden="true" />
					<span className={styles.ring} aria-hidden="true" />
					<Image
						src="/LOGO_SOBRAO_WHITE.png"
						alt="Sobrao Vape Store"
						fill
						priority
						sizes="230px"
						className={styles.logo}
					/>
				</div>
				<div className={styles.bar} aria-hidden="true" />
				<p className={styles.label}>
					{label}
					<span className={styles.dots} aria-hidden="true">
						<span>.</span>
						<span>.</span>
						<span>.</span>
					</span>
				</p>
			</div>
		</div>
	)
}
