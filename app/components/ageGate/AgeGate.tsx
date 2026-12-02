'use client'

import Image from 'next/image'
import { useEffect, useState } from 'react'

const AGE_VERIFIED_KEY = 'sobrao-age-verified'

export default function AgeGate() {
	const [gateState, setGateState] = useState<'checking' | 'visible' | 'verified' | 'denied'>(
		'checking'
	)

	useEffect(() => {
		try {
			if (window.localStorage.getItem(AGE_VERIFIED_KEY) === 'true') {
				setGateState('verified')
				return
			}
		} catch {
			// Si el navegador bloquea storage, se muestra la validación por sesión.
		}

		const timer = window.setTimeout(() => setGateState('visible'), 1000)
		return () => window.clearTimeout(timer)
	}, [])

	useEffect(() => {
		if (gateState === 'checking' || gateState === 'verified') return
		const previousOverflow = document.body.style.overflow
		document.body.style.overflow = 'hidden'
		return () => {
			document.body.style.overflow = previousOverflow
		}
	}, [gateState])

	function confirmAge() {
		try {
			window.localStorage.setItem(AGE_VERIFIED_KEY, 'true')
		} catch {
			// Si el navegador bloquea storage, se permite la sesión actual.
		}
		setGateState('verified')
	}

	if (gateState === 'checking' || gateState === 'verified') return null

	return (
		<div
			className="fixed inset-0 z-[100] grid place-items-center overflow-y-auto bg-[#090721]/90 px-5 py-16 backdrop-blur-sm"
			role="dialog"
			aria-modal="true"
			aria-labelledby="age-gate-title"
		>
			<div className="age-gate-enter relative mt-16 w-full max-w-md">
				<Image
					src="/LOGO_SOBRAO_WHITE.png"
					alt="Sobrao Vape Store"
					width={190}
					height={86}
					className="absolute left-1/2 top-0 h-auto w-48 -translate-x-1/2 -translate-y-[115%] object-contain sm:w-52"
					priority
				/>

				<div className="rounded-[1.75rem] border border-white/15 bg-[#2B1F97] px-6 py-8 text-center shadow-[0_28px_70px_rgba(0,0,0,0.48)] sm:px-9 sm:py-10">

				{gateState === 'denied' ? (
					<>
						<h1 id="age-gate-title" className="text-3xl uppercase leading-none text-white [font-family:var(--font-thunder)] sm:text-4xl">
							Acceso restringido
						</h1>
						<p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-white/85 sm:text-base">
							Lo sentimos, esta web es exclusiva para personas mayores de 18 años.
						</p>
					</>
				) : (
					<>
						<p className="text-xs font-bold uppercase tracking-[0.22em] text-[#DEDCFF]">Nos preocupamos por ti</p>
						<h1 id="age-gate-title" className="mt-3 text-4xl uppercase leading-[0.9] text-white [font-family:var(--font-thunder)] sm:text-5xl">
							¿Eres mayor de edad?
						</h1>
						<p className="mx-auto mt-4 max-w-sm text-sm leading-6 text-white/85 sm:text-base">
							Debes tener 18 años o más para ingresar y conocer nuestros productos.
						</p>
						<div className="mt-7 grid grid-cols-2 gap-3">
							<button
								type="button"
								onClick={() => setGateState('denied')}
								className="rounded-xl bg-[#6B5BD6] px-3 py-3 text-xs font-black uppercase leading-tight tracking-wide text-white transition hover:bg-[#FF4F79] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#2B1F97] sm:px-5 sm:text-sm"
							>
								No, soy menor de edad
							</button>
							<button
								type="button"
								onClick={confirmAge}
								className="rounded-xl bg-[#DEDCFF] px-3 py-3 text-xs font-black uppercase leading-tight tracking-wide text-[#2B1F97] shadow-[0_0_22px_rgba(255,255,255,0.38)] transition hover:scale-[1.03] hover:bg-[#FF4F79] hover:text-white hover:shadow-[0_0_28px_rgba(255,79,121,0.6)] focus:outline-none focus:ring-2 focus:ring-white focus:ring-offset-2 focus:ring-offset-[#2B1F97] sm:px-5 sm:text-sm"
							>
								Sí, soy mayor de 18
							</button>
						</div>
					</>
				)}
				</div>
			</div>
		</div>
	)
}
