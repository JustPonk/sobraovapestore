import type { FlavorFamily } from './smartSearch.ts'

/** Un sabor con stock que el asistente puede recomendar. */
export interface AssistantOption {
	variantId: string
	productId: string
	name: string
	flavor: string
	slug: string
	image: string
	price: number
	puffs: number | null
	families: FlavorFamily[]
	/** «Necesita la batería…» cuando no funciona solo. */
	note: string | null
}

export interface Answers {
	flavor: FlavorFamily | 'todos'
	size: 'compacto' | 'grande' | 'todos'
	budget: '35' | '70' | 'todos'
}

export interface Question<K extends keyof Answers = keyof Answers> {
	key: K
	title: string
	choices: Array<{ value: Answers[K]; label: string; detail?: string }>
}

/** Límite de caladas entre un equipo compacto y uno grande. */
const COMPACT = 5000

export const QUESTIONS: Question[] = [
	{
		key: 'flavor',
		title: '¿Qué sabor buscas?',
		choices: [
			{ value: 'frutal', label: 'Frutal' },
			{ value: 'fresco', label: 'Fresco o mentolado' },
			{ value: 'bebida', label: 'Tipo bebida' },
			{ value: 'todos', label: 'Me da igual' },
		],
	},
	{
		key: 'size',
		title: '¿Qué tamaño prefieres?',
		choices: [
			{ value: 'compacto', label: 'Compacto', detail: 'Hasta 5,000 caladas' },
			{ value: 'grande', label: 'Que dure más', detail: 'Más de 5,000 caladas' },
			{ value: 'todos', label: 'Me da igual' },
		],
	},
	{
		key: 'budget',
		title: '¿Cuál es tu presupuesto?',
		choices: [
			{ value: '35', label: 'Hasta S/ 35' },
			{ value: '70', label: 'Hasta S/ 70' },
			{ value: 'todos', label: 'Sin límite' },
		],
	},
]

function fits(option: AssistantOption, { flavor = 'todos', size = 'todos', budget = 'todos' }: Partial<Answers>) {
	return (
		(flavor === 'todos' || option.families.includes(flavor)) &&
		(size === 'todos' || (option.puffs !== null && (size === 'compacto' ? option.puffs <= COMPACT : option.puffs > COMPACT))) &&
		(budget === 'todos' || option.price <= Number(budget))
	)
}

/** Respuestas que todavía llevan a algún producto: nunca se ofrece un camino sin salida. */
export function openChoices(options: AssistantOption[], question: Question, answers: Partial<Answers>) {
	return question.choices.filter(({ value }) => options.some((option) => fits(option, { ...answers, [question.key]: value })))
}

/**
 * Hasta `limit` opciones de productos distintos primero. Antes van las que
 * funcionan solas y las de sabor más puro: «mentolado» empieza por la menta.
 */
export function recommend(options: AssistantOption[], answers: Partial<Answers>, limit = 3): AssistantOption[] {
	const mixed = (option: AssistantOption) => (answers.flavor && answers.flavor !== 'todos' ? option.families.length : 0)
	const matching = options
		.filter((option) => fits(option, answers))
		.sort((a, b) => Number(Boolean(a.note)) - Number(Boolean(b.note)) || mixed(a) - mixed(b))
	const seen = new Map<string, number>()
	return matching
		.map((option) => {
			const turn = seen.get(option.productId) ?? 0
			seen.set(option.productId, turn + 1)
			return { option, turn }
		})
		.sort((a, b) => a.turn - b.turn)
		.slice(0, limit)
		.map(({ option }) => option)
}

const FLAVOR_TEXT = { frutal: 'frutal', fresco: 'fresco o mentolado', bebida: 'tipo bebida' }

/** Mensaje de WhatsApp ya escrito con lo que la persona eligió. */
export function requestMessage(answers: Partial<Answers>, options: AssistantOption[] = []): string {
	const parts = [
		answers.flavor && answers.flavor !== 'todos' ? `sabor ${FLAVOR_TEXT[answers.flavor]}` : '',
		answers.size === 'compacto' ? 'tamaño compacto' : answers.size === 'grande' ? 'que dure más' : '',
		answers.budget && answers.budget !== 'todos' ? `hasta S/ ${answers.budget}` : '',
	].filter(Boolean)
	const seen = options.length ? ` Me salieron: ${options.map(({ name, flavor }) => `${name} ${flavor}`.trim()).join(', ')}.` : ''
	return parts.length ? `Hola, busco un vape: ${parts.join(', ')}.${seen} ¿Me ayudan a elegir?` : `Hola, ¿me ayudan a elegir un vape?${seen}`
}
