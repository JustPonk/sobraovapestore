'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ChevronRight, Instagram, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState, type SyntheticEvent } from 'react'

import { CHAT_ID } from '@/app/components/sobradin/Sobradin'
import { openChoices, QUESTIONS, recommend, requestMessage, type Answers, type AssistantOption } from '@/utils/assistant'
import { formatPEN } from '@/utils/format'
import { splitFlavor } from '@/utils/productFacts'

import { reveal, travel } from './guide'
import { FORM_READY, missingField, paySteps, PURCHASE_INTRO, purchaseStage, reviewSteps, type PurchaseStage } from './purchase'
import { buyingSteps, FAQ, NICOTINE_NOTICE, productHref, storeSteps, WHATSAPP_DEFAULT, type Destination, type TourStep } from './script'
import Spotlight from './Spotlight'
import styles from './assistant.module.css'

const WHATSAPP_NUMBER = '51960714471'
const INSTAGRAM_URL = 'https://www.instagram.com/sobraostorepe/'
const whatsapp = (message: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`

/** Ritmo de escritura: una pausa con puntos y luego palabra por palabra. */
const WORD_MS = 38
const thinking = (text: string) => Math.min(1100, 450 + text.length * 5)
const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))
const isCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface Message {
	id: number
	from: 'bot' | 'persona'
	text: string
	options?: AssistantOption[]
}

interface Reply {
	label: string
	/** La respuesta principal se ve más. */
	main?: boolean
	/** Abre WhatsApp con este mensaje en vez de seguir el chat. */
	whatsapp?: string
	run?: () => void
}

function BotText({ text }: { text: string }) {
	const words = text.split(' ')
	const [count, setCount] = useState(1)
	const done = count >= words.length

	useEffect(() => {
		if (done) return
		const timer = window.setTimeout(() => setCount((current) => (isCalm() ? words.length : current + 1)), WORD_MS)
		return () => window.clearTimeout(timer)
	}, [count, done, words.length])

	// Los lectores de pantalla reciben la frase entera, no palabra por palabra.
	return (
		<>
			<span className="sr-only">{text}</span>
			<span aria-hidden="true">{words.slice(0, count).join(' ')}</span>
		</>
	)
}

function OptionCard({ option, disabled, onPick }: { option: AssistantOption; disabled: boolean; onPick: () => void }) {
	const flavor = splitFlavor(option.flavor)
	return (
		<button
			type="button"
			onClick={onPick}
			disabled={disabled}
			className="flex w-full items-center gap-3 rounded-2xl border border-[#2b1f97]/15 bg-white p-2.5 text-left text-[#0e0c33]! transition enabled:hover:border-[#2b1f97]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1f97]"
		>
			<span className="relative h-16 w-13 shrink-0 overflow-hidden rounded-xl bg-[#dcd5ff]">
				<Image src={option.image} alt="" fill sizes="52px" className="object-contain p-1" />
			</span>
			<span className="min-w-0 flex-1">
				<span className="block text-[0.95rem] font-bold leading-tight">{option.name}</span>
				<span className="block text-[0.82rem] leading-snug text-[#0e0c33]/75">
					{flavor.detail ?? flavor.name}
					{option.puffs ? ` · hasta ${option.puffs.toLocaleString('en-US')} caladas` : ''}
				</span>
				{option.note ? <span className="block text-[0.8rem] font-medium leading-snug text-[#2b1f97]">{option.note}</span> : null}
				<span className="block text-[1rem] font-black text-[#2b1f97]">{formatPEN(option.price)}</span>
			</span>
			<ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-[#2b1f97]/50" />
		</button>
	)
}

/**
 * Chat de ayuda con respuestas por botones. Usa solo el catálogo y los textos
 * de la web, y puede llevar a la persona por las páginas mientras conversa.
 */
export default function Assistant({
	open,
	onClose,
	onTarget,
	onTalk,
}: {
	open: boolean
	onClose: () => void
	/** Avisa a Sobradín qué se está señalando y cuándo habla. */
	onTarget: (element: HTMLElement | null) => void
	onTalk: (talking: boolean) => void
}) {
	const router = useRouter()
	const panelRef = useRef<HTMLElement>(null)
	const logRef = useRef<HTMLDivElement>(null)
	const contentRef = useRef<HTMLDivElement>(null)
	const nextId = useRef(0)
	/** Cada respuesta abre un turno nuevo: lo que quedaba pendiente del anterior se descarta. */
	const turn = useRef(0)
	/** Paso de la compra del que ya se habló. */
	const stage = useRef<PurchaseStage | null>(null)
	const catalog = useRef<Promise<AssistantOption[]> | null>(null)

	const [messages, setMessages] = useState<Message[]>([])
	const [typing, setTyping] = useState(true)
	const [replies, setReplies] = useState<Reply[]>([])
	const [marked, setMarked] = useState<HTMLElement | null>(null)
	/** Mientras pasea por la página, el chat se encoge para dejarla ver. */
	const [guiding, setGuiding] = useState(false)
	const [help, setHelp] = useState(WHATSAPP_DEFAULT)

	const loadOptions = () => {
		catalog.current ??= fetch('/api/assistant')
			.then((response) => {
				if (!response.ok) throw new Error(String(response.status))
				return response.json() as Promise<{ options: AssistantOption[] }>
			})
			.then(({ options }) => options)
		return catalog.current.catch((): null => {
			catalog.current = null
			return null
		})
	}

	const add = (message: Omit<Message, 'id'>) => setMessages((current) => [...current, { ...message, id: ++nextId.current }])

	/** Escribe las frases una por una y al final muestra las respuestas. */
	const say = async (lines: Array<string | { text: string; options: AssistantOption[] }>, next: Reply[], id = turn.current) => {
		for (const line of lines) {
			const message = typeof line === 'string' ? { text: line } : line
			setTyping(true)
			await pause(thinking(message.text))
			if (id !== turn.current) return
			setTyping(false)
			add({ from: 'bot', ...message })
			onTalk(true)
			await pause(isCalm() ? 150 : message.text.split(' ').length * WORD_MS + 250)
			onTalk(false)
			if (id !== turn.current) return
		}
		setReplies(next)
	}

	const pick = (reply: Reply) => {
		turn.current++
		panelRef.current?.focus({ preventScroll: true })
		add({ from: 'persona', text: reply.label })
		setReplies([])
		setMarked(null)
		reply.run?.()
	}

	/** Lleva a un lugar de la página y cuenta lo que hay ahí. */
	const guide = async (to: Destination, text: string | (() => string), next: Reply[]) => {
		const id = turn.current
		setGuiding(true)
		setTyping(true)
		const element = await travel(to, router.push, panelRef.current)
		if (id !== turn.current) return
		if (element) {
			reveal(element, panelRef.current)
			setMarked(element)
			// Si la página se acomodó mientras cargaba, se corrige una vez.
			window.setTimeout(() => {
				if (id === turn.current) reveal(element, panelRef.current)
			}, 900)
		}
		await say([typeof text === 'string' ? text : text()], next, id)
	}

	const talk: Reply = { label: 'Hablar con una persona', whatsapp: WHATSAPP_DEFAULT }

	// Durante la compra no se ofrece nada que saque a la persona de ella.
	const menu = (): Reply[] => purchaseStage() ? [
		{ label: 'Ayúdame con este paso', run: () => void helpPurchase() },
		{ label: 'Envíos y pagos', run: () => void askFaq() },
		talk,
	] : [
		{ label: 'Ayúdame a elegir', run: () => void choose({}) },
		{ label: 'Enséñame a comprar', run: () => void startTour() },
		{ label: '¿Dónde está mi pedido?', run: () => void askOrder() },
		{ label: 'Envíos y pagos', run: () => void askFaq() },
		talk,
	]
	const more: Reply = {
		label: 'Otra consulta',
		run: () => {
			setGuiding(false)
			setHelp(WHATSAPP_DEFAULT)
			void say(['Claro, dime. ¿Qué más necesitas?'], menu())
		},
	}

	/** Ayuda según el paso de la compra: datos, revisión o pago. */
	const helpPurchase = () => {
		const now = purchaseStage()
		if (now === 'revisar') return showStep(reviewSteps, 0, [more, talk])
		if (now === 'pagar') return showStep(paySteps, 0, [more, talk])
		return fillNext()
	}

	/** Señala el siguiente dato vacío y avanza solo cuando la persona lo completa. */
	const fillNext = async (previous?: string): Promise<void> => {
		const id = turn.current
		const missing = missingField()
		if (!missing) return guide(FORM_READY, FORM_READY.text, [more, talk])
		const { name, element, step } = missing
		const advance = () => {
			// Al salir del campo la página ya tiene el dato nuevo.
			window.setTimeout(() => {
				if (id !== turn.current) return
				turn.current++
				setReplies([])
				setMarked(null)
				void fillNext(name)
			}, 150)
		}
		element.addEventListener('change', advance, { once: true })
		await guide(step, name === previous ? `Ese dato todavía no está completo. ${step.text}` : step.text, [
			{ label: 'Listo, sigamos', main: true, run: () => void fillNext(name) },
			{ label: 'Terminar', run: more.run },
		])
	}

	const greetPurchase = (now: PurchaseStage, first: boolean) => {
		const { text, label } = PURCHASE_INTRO[now]
		stage.current = now
		setGuiding(false)
		setHelp(now === 'pagar' ? 'Hola, necesito ayuda para pagar mi pedido.' : 'Hola, necesito ayuda para terminar mi compra.')
		return say(
			[...(first ? ['¡Hola! Soy Sobradín, el asistente automático de Sobrao.'] : []), text],
			[{ label, main: true, run: () => void helpPurchase() }, ...menu().slice(1)]
		)
	}

	const greet = () => {
		const buying = purchaseStage()
		if (buying) return greetPurchase(buying, true)
		const { pathname, search } = window.location
		const onProduct = pathname.startsWith('/producto/')
		const onPromos = search.includes('filter=promociones')
		const suggestion: Reply = onProduct
			? { label: 'Sí, explícame', main: true, run: () => void showStep(buyingSteps(), 0) }
			: onPromos
				? { label: 'Sí, ayúdame', main: true, run: () => void choose({}) }
				: { label: 'Sí, llévame', main: true, run: () => void showPromos() }
		const rest = menu().filter(({ label }) => !(onProduct && label === 'Enséñame a comprar') && !(onPromos && label === 'Ayúdame a elegir'))
		return say(
			[
				'¡Hola! Soy Sobradín, el asistente automático de Sobrao.',
				onProduct ? '¿Te explico cómo comprar este producto?' : onPromos ? '¿Te ayudo a elegir uno según lo que te gusta?' : '¿Te llevo a ver las promociones? También puedo ayudarte con esto:',
			],
			[suggestion, ...rest]
		)
	}

	const showPromos = () =>
		guide({ href: '/tienda?filter=promociones' }, 'Aquí están las promociones. Mira con calma, me quedo contigo. ¿Quieres que te ayude a elegir?', [
			{ label: 'Sí, ayúdame', main: true, run: () => void choose({}) },
			{ label: 'Enséñame a comprar', run: () => void startTour() },
			more,
		])

	const choose = async (answers: Partial<Answers>) => {
		const id = turn.current
		setGuiding(false)
		setTyping(true)
		const options = await loadOptions()
		if (id !== turn.current) return
		if (!options?.length) {
			return say(
				[options ? 'Ahora mismo no hay sabores con stock. Escríbenos y te avisamos.' : 'No pude revisar el stock en este momento.'],
				[...(options ? [] : [{ label: 'Intentar otra vez', main: true, run: () => void choose(answers) }]), { label: 'Preguntar por WhatsApp', whatsapp: requestMessage(answers) }, more]
			)
		}

		const step = QUESTIONS.findIndex(({ key }) => answers[key] === undefined)
		if (step === -1) return showResults(options, answers)
		const question = QUESTIONS[step]
		const before = QUESTIONS[step - 1]
		await say(step ? [question.title] : ['Vamos. Son tres preguntas rápidas.', question.title], [
			...openChoices(options, question, answers).map(({ value, label, detail }) => ({
				label: detail ? `${label} (${detail.charAt(0).toLowerCase()}${detail.slice(1)})` : label,
				run: () => void choose({ ...answers, [question.key]: value }),
			})),
			...(before ? [{ label: 'Volver atrás', run: () => void choose({ ...answers, [before.key]: undefined }) }] : []),
		])
	}

	const showResults = (options: AssistantOption[], answers: Partial<Answers>) => {
		const found = recommend(options, answers)
		const message = requestMessage(answers, found)
		setGuiding(false)
		setHelp(message)
		return say(
			[
				{ text: found.length === 1 ? 'Esto tiene stock ahora y va con lo que buscas:' : 'Estos tienen stock ahora y van con lo que buscas:', options: found },
				`El que más se acerca es ${found[0].name}, ${splitFlavor(found[0].flavor).name}. ¿Te llevo a verlo?`,
			],
			[
				{ label: 'Sí, llévame', main: true, run: () => void showProduct(found[0], answers) },
				{ label: 'Cambiar mis respuestas', run: () => void choose({}) },
				{ label: 'Preguntar por WhatsApp', whatsapp: message },
				more,
			]
		)
	}

	const showProduct = (option: AssistantOption, answers: Partial<Answers>) =>
		guide(
			{ href: productHref(option), target: '[data-tour="comprar"]' },
			`Este es ${option.name} en ${splitFlavor(option.flavor).name}, a ${formatPEN(option.price)}. El sabor ya está elegido. ¿Te explico cómo comprarlo?`,
			[
				{ label: 'Sí, explícame', main: true, run: () => void showStep(buyingSteps(productHref(option)), 0) },
				{
					label: 'Ver las otras opciones',
					run: () => void loadOptions().then((options) => (options?.length ? showResults(options, answers) : choose(answers))),
				},
				more,
			]
		)

	const startTour = async () => {
		const id = turn.current
		setGuiding(true)
		setTyping(true)
		const options = (await loadOptions()) ?? []
		if (id !== turn.current) return
		// Mejor un producto con varios sabores: así se puede enseñar a elegirlos.
		const example = options.find((option) => options.some((other) => other !== option && other.productId === option.productId)) ?? options[0]
		await showStep(storeSteps(example), 0)
	}

	const showStep = (steps: TourStep[], index: number, ending?: Reply[]): Promise<void> => {
		const { text, ...to } = steps[index]
		const last = index === steps.length - 1
		return guide(
			to,
			`${index + 1} de ${steps.length}. ${text}`,
			last
				? (ending ?? [{ label: 'Ayúdame a elegir', main: true, run: () => void choose({}) }, more])
				: [
						{ label: 'Siguiente', main: true, run: () => void showStep(steps, index + 1, ending) },
						{ label: 'Terminar', run: more.run },
					]
		)
	}

	const askOrder = () => {
		const message = 'Hola, quiero saber el estado de mi pedido. Mi número de pedido es: '
		setHelp(message)
		setGuiding(false)
		return say(
			['Si compraste con tu cuenta, el estado está en Mis compras. ¿Te llevo?'],
			[
				{
					label: 'Sí, llévame',
					main: true,
					run: () =>
						void guide(
							// Sin sesión, la página lleva a iniciarla: se espera a ver cuál de las dos quedó.
							{ href: '/mis-compras', target: 'main form, main h1' },
							() => (window.location.pathname === '/mis-compras' ? 'Aquí ves tus pedidos y en qué va cada uno.' : 'Primero inicia sesión con la cuenta con la que compraste. Luego abre Mis compras y verás en qué va tu pedido.'),
							[{ label: 'Preguntar por WhatsApp', whatsapp: message }, more]
						),
				},
				{ label: 'Compré sin cuenta', run: () => void say(['Entonces escríbenos por WhatsApp con tu número de pedido y te decimos en qué va.'], [{ label: 'Abrir WhatsApp', main: true, whatsapp: message }, more]) },
				more,
			]
		)
	}

	const askFaq = () => {
		setGuiding(false)
		setHelp('Hola, tengo una consulta sobre envíos o pagos.')
		return say(
			['¿Qué quieres saber?'],
			[
				...FAQ.map(({ question, answer, to }) => ({
					label: question,
					run: () =>
						void say(
							purchaseStage() ? [answer] : [answer, '¿Te llevo a leer el detalle?'],
							[
								...(purchaseStage() ? [] : [{ label: 'Sí, llévame', main: true, run: () => void guide(to, 'Aquí está todo el detalle.', [{ label: 'Otra pregunta de envíos y pagos', run: () => void askFaq() }, more]) }]),
								{ label: 'Otra pregunta de envíos y pagos', run: () => void askFaq() },
								more,
							]
						),
				})),
				more,
			]
		)
	}

	const restart = () => {
		turn.current++
		setMessages([])
		setReplies([])
		setMarked(null)
		setGuiding(false)
		setHelp(WHATSAPP_DEFAULT)
		void greet()
	}

	// La conversación empieza al abrir el chat por primera vez.
	useEffect(() => {
		const timer = window.setTimeout(() => void greet())
		return () => window.clearTimeout(timer)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [])

	useEffect(() => {
		if (open) panelRef.current?.focus({ preventScroll: true })
	}, [open])

	// Al pasar a otro paso de la compra, la ayuda cambia con él.
	useEffect(() => {
		if (!open) return
		const check = () => {
			const now = purchaseStage()
			if (now === stage.current) return
			stage.current = now
			if (!now || !nextId.current) return
			turn.current++
			setReplies([])
			setMarked(null)
			void greetPurchase(now, false)
		}
		const timer = window.setInterval(check, 500)
		return () => window.clearInterval(timer)
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [open])

	// Siempre a la vista lo último que se escribió.
	useEffect(() => {
		const log = logRef.current
		if (!log || !contentRef.current) return
		const observer = new ResizeObserver(() => log.scrollTo({ top: log.scrollHeight, behavior: 'instant' }))
		observer.observe(contentRef.current)
		observer.observe(log)
		return () => observer.disconnect()
	}, [])

	useEffect(() => onTarget(marked), [marked, onTarget])

	const close = () => {
		setMarked(null)
		onClose()
	}

	// Las páginas con escenas escuchan la rueda y el teclado: aquí dentro no deben moverse.
	const keepInside = (event: SyntheticEvent) => event.stopPropagation()
	const lastOptions = messages.findLast(({ options }) => options)?.id

	return (
		<>
			{open && marked ? <Spotlight element={marked} /> : null}
			<section
				ref={panelRef}
				id={CHAT_ID}
				tabIndex={-1}
				hidden={!open}
				aria-label="Chat con Sobradín"
				onWheel={keepInside}
				onTouchStart={keepInside}
				onKeyDown={(event) => {
					event.stopPropagation()
					if (event.key === 'Escape') close()
				}}
				data-guiding={guiding || undefined}
				className={`${styles.panel} fixed z-[75] flex-col overflow-hidden rounded-3xl bg-[#f8f7ff] text-[#0e0c33] shadow-[0_20px_60px_rgba(11,7,52,0.4)] outline-none ring-1 ring-[#0e0c33]/15`}
			>
				<header className="flex shrink-0 items-center bg-[#0e0c33] py-2 pl-4 pr-2 text-white">
					<div className="min-w-0 flex-1">
						<h2 className="text-[1.4rem] uppercase leading-none text-white">Sobradín</h2>
						<p className="mt-1 text-[0.78rem] leading-none text-[#d3ceff]">Asistente automático</p>
					</div>
					<a
						href={whatsapp(help)}
						target="_blank"
						rel="noreferrer"
						aria-label="Hablar con una persona por WhatsApp"
						title="Hablar con una persona por WhatsApp"
						className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
					>
						<Image src="/icons/whatsapp.svg" alt="" width={32} height={32} className="h-8 w-8" />
					</a>
					<a href={INSTAGRAM_URL} target="_blank" rel="noreferrer" aria-label="Instagram de Sobrao" title="Instagram de Sobrao" className="grid h-11 w-11 shrink-0 place-items-center rounded-full transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white">
						<span className="grid h-8 w-8 place-items-center rounded-full bg-white text-[#2b1f97]">
							<Instagram aria-hidden="true" className="h-5 w-5" strokeWidth={2.4} />
						</span>
					</a>
					<button type="button" onClick={restart} aria-label="Empezar de nuevo" title="Empezar de nuevo" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white! transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white">
						<RotateCcw aria-hidden="true" className="h-5 w-5" />
					</button>
					<button type="button" onClick={close} aria-label="Cerrar el chat" title="Cerrar el chat" className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white! transition hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white">
						<X aria-hidden="true" className="h-5 w-5" />
					</button>
				</header>

				<div ref={logRef} role="log" aria-label="Conversación" className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
					<div ref={contentRef} className="flex flex-col gap-2 px-3 py-3">
						{messages.map((message) =>
							message.from === 'persona' ? (
								<p key={message.id} className={`${styles.message} ml-10 self-end rounded-2xl rounded-br-md bg-[#2b1f97] px-3.5 py-2 text-[0.95rem] leading-snug text-white`}>
									{message.text}
								</p>
							) : (
								<div key={message.id} className={`${styles.message} flex flex-col gap-2`}>
									<p className="mr-8 self-start rounded-2xl rounded-bl-md bg-white px-3.5 py-2 text-[0.95rem] leading-snug shadow-[0_1px_4px_rgba(14,12,51,0.12)]">
										<BotText text={message.text} />
									</p>
									{message.options?.map((option) => (
										<OptionCard
											key={option.variantId}
											option={option}
											disabled={!replies.length || message.id !== lastOptions}
											onPick={() => pick({ label: `Llévame a ${option.name}`, run: () => void showProduct(option, {}) })}
										/>
									))}
									{message.options ? <p className="text-[0.78rem] font-medium leading-snug text-[#0e0c33]/75">{NICOTINE_NOTICE}</p> : null}
								</div>
							)
						)}
						{typing ? (
							<p className={`${styles.typing} flex w-fit gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3.5 shadow-[0_1px_4px_rgba(14,12,51,0.12)]`}>
								<span className="sr-only">Escribiendo</span>
								<i />
								<i />
								<i />
							</p>
						) : null}
					</div>
				</div>

				{replies.length ? (
					<div role="group" aria-label="Tus respuestas" className={`${styles.message} flex max-h-[45%] shrink-0 flex-wrap justify-end gap-2 overflow-y-auto overscroll-contain border-t border-[#2b1f97]/10 bg-white px-3 py-2.5`}>
						{replies.map((reply) => {
							const look = `inline-flex min-h-10 items-center rounded-full border px-3.5 py-1.5 text-left text-[0.9rem]! font-bold! leading-tight! transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2b1f97] ${
								reply.main ? 'border-[#2b1f97] bg-[#2b1f97] text-white! hover:bg-[#0e0c33]' : 'border-[#2b1f97]/35 bg-white text-[#2b1f97]! hover:bg-[#dedcff]'
							}`
							return reply.whatsapp ? (
								<a key={reply.label} href={whatsapp(reply.whatsapp)} target="_blank" rel="noreferrer" className={look}>
									{reply.label}
								</a>
							) : (
								<button key={reply.label} type="button" onClick={() => pick(reply)} className={look}>
									{reply.label}
								</button>
							)
						})}
					</div>
				) : null}
			</section>
		</>
	)
}
