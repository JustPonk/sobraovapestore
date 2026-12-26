'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Check, CircleX, Clock, Copy, Download } from 'lucide-react'
import { useEffect, useState } from 'react'

import PurchaseSteps from '@/app/components/purchaseSteps/purchaseSteps'
import { REVIEW_HOURS, YAPE_NAME, type PaymentStage } from '@/utils/checkout'
import { formatPEN } from '@/utils/format'
import { reportPayment } from './actions'

interface Props {
	id: string
	number: string
	total: number
	stage: PaymentStage
	/** Hasta cuándo se guarda el pedido sin pagar. */
	deadline: string
	shipping: number
	yapePhone: string
	whatsapp: string
	signedIn: boolean
}

const card = 'rounded-3xl bg-white p-5 shadow-[0_14px_36px_rgba(31,42,155,0.1)] sm:p-7'
const primary =
	'inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-2xl bg-[#2b1f97] px-6 py-3 text-lg font-bold! text-white! transition hover:bg-[#0e0c33] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#2b1f97] disabled:opacity-60'
const secondary =
	'inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-[#2b1f97]/30 bg-white px-5 py-2.5 font-bold! text-[#2b1f97]! transition hover:bg-[#f1efff] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1f97]'

function CopyRow({ label, shown, value, tour }: { label: string; shown: string; value: string; tour: string }) {
	const [state, setState] = useState<'listo' | 'copiado' | 'manual'>('listo')
	const copy = async () => {
		try {
			await navigator.clipboard.writeText(value)
			setState('copiado')
		} catch {
			setState('manual')
		}
		window.setTimeout(() => setState('listo'), 2500)
	}
	return (
		<div data-tour={tour} className="flex items-center justify-between gap-3 rounded-2xl bg-[#f1efff] py-3 pl-4 pr-3">
			<div className="min-w-0">
				<p className="text-sm text-slate-700">{label}</p>
				<p className="select-all text-2xl font-black leading-tight text-[#0e0c33]">{shown}</p>
			</div>
			<button type="button" onClick={() => void copy()} aria-label={`Copiar ${label.toLowerCase()}`} className="inline-flex min-h-11 min-w-28 items-center justify-center gap-2 rounded-xl bg-white px-3 font-bold! text-[#2b1f97]! ring-1 ring-[#2b1f97]/25 transition hover:bg-[#dedcff] focus-visible:outline-2 focus-visible:outline-[#2b1f97]">
				{state === 'copiado' ? <Check aria-hidden="true" className="h-5 w-5" /> : <Copy aria-hidden="true" className="h-5 w-5" />}
				<span aria-live="polite">{state === 'copiado' ? 'Copiado' : state === 'manual' ? 'Cópialo a mano' : 'Copiar'}</span>
			</button>
		</div>
	)
}

/** Tiempo que queda, o null hasta que el navegador lo calcula. */
function useTimeLeft(deadline: string, running: boolean) {
	const [left, setLeft] = useState<number | null>(null)
	useEffect(() => {
		if (!running) return
		const tick = () => setLeft(Math.max(0, new Date(deadline).getTime() - Date.now()))
		const first = window.setTimeout(tick)
		const timer = window.setInterval(tick, 1000)
		return () => {
			window.clearTimeout(first)
			window.clearInterval(timer)
		}
	}, [deadline, running])
	return left
}

const clock = (ms: number) => {
	const seconds = Math.floor(ms / 1000)
	const two = (value: number) => String(value).padStart(2, '0')
	return `${Math.floor(seconds / 3600)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`
}

export default function OrderPayment({ id, number, total, stage, deadline, shipping, yapePhone, whatsapp, signedIn }: Props) {
	const router = useRouter()
	const left = useTimeLeft(deadline, stage === 'por-pagar')
	const [busy, setBusy] = useState(false)
	const [error, setError] = useState<string | null>(null)
	const help = (text: string) => `https://wa.me/${whatsapp}?text=${encodeURIComponent(text)}`

	// La pantalla se actualiza sola cuando el equipo aprueba o el plazo termina.
	useEffect(() => {
		if (stage !== 'por-pagar' && stage !== 'en-revision') return
		const refresh = () => document.visibilityState === 'visible' && router.refresh()
		const timer = window.setInterval(refresh, 30000)
		document.addEventListener('visibilitychange', refresh)
		return () => {
			window.clearInterval(timer)
			document.removeEventListener('visibilitychange', refresh)
		}
	}, [stage, router])

	const report = async () => {
		setBusy(true)
		setError(null)
		const res = await reportPayment(id).catch(() => ({ ok: false, message: 'Se cortó la conexión. Inténtalo otra vez.' }))
		if (res.ok) {
			router.refresh()
			window.scrollTo({ top: 0, behavior: 'instant' })
		} else setError(res.message ?? 'No pudimos registrar tu aviso.')
		setBusy(false)
	}

	if (stage !== 'por-pagar') {
		const view = {
			'en-revision': {
				icon: Clock,
				tone: 'bg-amber-100 text-amber-900',
				title: 'Estamos verificando tu pago',
				text: `Ya no corre el tiempo de reserva. Revisamos tu Yape, como máximo en ${REVIEW_HOURS} horas, y esta pantalla se actualiza sola.`,
				message: `Hola, ya pagué el pedido ${number} por ${formatPEN(total)}.`,
			},
			confirmado: {
				icon: Check,
				tone: 'bg-emerald-100 text-emerald-900',
				title: 'Pago confirmado',
				text: 'Gracias por tu compra. Seguimos con la preparación y la entrega de tu pedido.',
				message: `Hola, quiero coordinar la entrega de mi pedido ${number}.`,
			},
			cancelado: {
				icon: CircleX,
				tone: 'bg-rose-100 text-rose-900',
				title: 'Este pedido se canceló',
				text: 'Los productos volvieron a la tienda. Si ya habías pagado, no vuelvas a yapear: escríbenos y lo resolvemos.',
				message: `Hola, mi pedido ${number} figura cancelado y necesito ayuda.`,
			},
		}[stage]
		const Icon = view.icon
		return (
			<div className="mx-auto max-w-xl space-y-6">
				{stage === 'cancelado' ? null : <PurchaseSteps current={stage === 'confirmado' ? 'listo' : 'pagar'} />}
				<section className={`${card} text-center`}>
					<span className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${view.tone}`}><Icon aria-hidden="true" className="h-8 w-8" /></span>
					<h1 className="mt-4 text-4xl uppercase leading-none text-[#0e0c33]">{view.title}</h1>
					<p className="mt-3 text-lg leading-relaxed text-slate-700">{view.text}</p>
					<p className="mt-4 font-bold text-[#0e0c33]">Pedido {number}, {formatPEN(total)}</p>
					<div className="mt-6 space-y-3">
						<a href={help(view.message)} target="_blank" rel="noreferrer" className={primary}>Escribir por WhatsApp</a>
						{signedIn ? <Link href="/mis-compras" className={secondary}>Ver mis compras</Link> : null}
						<Link href="/tienda" className={secondary}>Volver a la tienda</Link>
					</div>
				</section>
			</div>
		)
	}

	return (
		<div data-compra="pagar" className="mx-auto w-full max-w-5xl space-y-6">
			<PurchaseSteps current="pagar" />
			<div className="text-center">
				<h1 className="text-4xl uppercase leading-none text-[#0e0c33] sm:text-5xl">Paga con Yape</h1>
				<p className="mt-2 text-lg text-slate-700">
					Pedido <strong>{number}</strong>.{' '}
					{left === null ? null : left > 0 ? <>Lo guardamos por <strong className="tabular-nums text-[#0e0c33]">{clock(left)}</strong></> : 'Se acabó el tiempo de reserva.'}
				</p>
			</div>

			<div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-6">
				<section aria-label="Datos para yapear" className={`${card} space-y-3`}>
					<CopyRow label="Monto exacto" shown={formatPEN(total)} value={total.toFixed(2)} tour="monto" />
					{yapePhone ? <CopyRow label="Número de Yape" shown={yapePhone.replace(/(\d{3})(?=\d)/g, '$1 ')} value={yapePhone} tour="numero" /> : null}
					<div data-tour="qr" className="rounded-2xl border border-[#2b1f97]/15 p-4 text-center">
						<Image src="/yape-qr.png" alt="QR de Yape de Sobrao" width={260} height={260} priority className="mx-auto h-auto w-full max-w-56 rounded-xl" />
						<a href="/yape-qr.png" download="yape-sobrao.png" className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-[#2b1f97]! transition hover:bg-[#f1efff] focus-visible:outline-2 focus-visible:outline-[#2b1f97]">
							<Download aria-hidden="true" className="h-5 w-5" />
							Guardar el QR
						</a>
					</div>
				</section>

				<section aria-labelledby="como-pagar" className={card}>
					<h2 id="como-pagar" className="text-2xl uppercase leading-none text-[#0e0c33]">Cómo hacerlo</h2>
					<ol className="mt-4 list-decimal space-y-3 pl-5 leading-relaxed text-slate-700 marker:font-black marker:text-[#2b1f97]">
						<li>Abre Yape y escanea el QR. Si estás en este mismo celular, copia el número y yapea a ese número.</li>
						<li>Escribe el monto exacto: <strong>{formatPEN(total)}</strong>.</li>
						<li data-tour="nombre">Antes de confirmar, revisa que salga el nombre <strong>{YAPE_NAME}</strong>.</li>
						<li>Vuelve aquí y toca «Ya pagué». No necesitas enviar ninguna captura.</li>
					</ol>
					<div data-tour="ya-pague" className="mt-6">
						<button type="button" onClick={() => void report()} disabled={busy || left === 0} className={primary}>
							<Check aria-hidden="true" className="h-6 w-6" />
							{busy ? 'Avisando…' : 'Ya pagué'}
						</button>
					</div>
					{error ? <p role="alert" className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 font-medium text-rose-800">{error}</p> : null}
					<a href={help(`Hola, necesito ayuda para pagar mi pedido ${number}.`)} target="_blank" rel="noreferrer" className={`${secondary} mt-3`}>Necesito ayuda</a>
					<p className="mt-5 border-t border-[#2b1f97]/10 pt-4 text-[0.95rem] leading-relaxed text-slate-700">
						{shipping ? <>El envío con Shalom cuesta <strong>{formatPEN(shipping)}</strong> y se paga aparte. Lo coordinamos contigo.</> : <strong>Tu envío es gratis.</strong>}
						{' '}También te mandamos este enlace a tu correo, por si cierras la página.
					</p>
				</section>
			</div>
		</div>
	)
}
