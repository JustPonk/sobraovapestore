/**
 * Buscador de la tienda: entiende sabores en español e inglés, errores de
 * escritura («sandya», «mentha»), precios («hasta 60 soles») y pedidos como
 * «barato» o «que dure». Todo se calcula aquí, sin servicios externos.
 */

export interface SearchDoc {
	name: string
	brand?: string | null
	category?: string | null
	tags?: string[]
	price: number
	puffs?: number | null
	hasStock: boolean
	flavors: Array<{ name: string; inStock: boolean }>
}

export interface SearchHit<T> {
	item: T
	/** Posición en `flavors` del sabor que coincidió, o null si coincidió el producto. */
	flavor: number | null
}

/** Palabras que significan lo mismo. La primera de cada lista es solo la más común. */
const SAME: string[][] = [
	['menta', 'mentolado', 'mentolada', 'mentol', 'mint', 'menthol'],
	['frio', 'ice', 'hielo', 'helado', 'helada', 'granizado', 'granizada', 'slush', 'fresco', 'fresca', 'freeze'],
	['sandia', 'watermelon', 'patilla'],
	['uva', 'grape'],
	['fresa', 'strawberry', 'frutilla'],
	['durazno', 'peach', 'melocoton'],
	['naranja', 'orange'],
	['platano', 'banana', 'banano'],
	['manzana', 'apple'],
	['arandano', 'blueberry', 'blue'],
	['limonada', 'lemonade', 'limon'],
	['mango'],
	['cola', 'cocacola'],
	['gaseosa', 'soda', 'refresco', 'bebida', 'cola', 'limonada', 'lemonade', 'colada'],
	['pina', 'colada', 'pineapple'],
	['frutal', 'fruta', 'frutas', 'frutos'],
	['bateria', 'pila'],
	['pod', 'pods', 'capsula', 'cartucho', 'repuesto'],
	['desechable', 'desechables', 'descartable', 'descartables'],
	['promociones', 'promocion', 'oferta', 'ofertas', 'descuento', 'descuentos', 'combo', 'combos'],
	['polo', 'polos', 'merch', 'merchandising', 'camiseta', 'ropa'],
	['negro', 'black'],
]
const FRUITS = ['sandia', 'uva', 'fresa', 'durazno', 'naranja', 'platano', 'manzana', 'arandano', 'mango', 'pina', 'frutos', 'berry']

const IGNORED = new Set(
	(
		'a al algo algun alguna busca buscar busco como con cual cuales cuanto de del deseo donde el en es esa ese esta este esto estan hacer hago hay hola ' +
		'la las lo los me mi mis muy necesito no o para pero por porfa puedo que quiero quisiera recomienda sabor sabores se sea ser si sin sobre soles ' +
		'su tenga tengan tiene tienen tienes tipo un una uno unos vape vapeador vapeadores vaper vapers vapes veo ver y ya'
	).split(' ')
)
const CHEAP = new Set(['barato', 'barata', 'baratos', 'baratas', 'economico', 'economica', 'economicos', 'comodo'])
const LASTING = new Set(['dure', 'duren', 'dura', 'duracion', 'durar', 'duradero', 'rinda', 'rendidor', 'caladas', 'puffs'])

export function normalize(value: string | null | undefined): string {
	return (value ?? '')
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.toLowerCase()
		.trim()
}

/** Cómo suena una palabra: «kiero» y «quiero», «sandya» y «sandia» quedan igual. */
function sound(word: string): string {
	return word
		.replace(/ph/g, 'f')
		.replace(/qu/g, 'k')
		.replace(/c(?=[ei])/g, 's')
		.replace(/c(?!h)/g, 'k')
		.replace(/z/g, 's')
		.replace(/v/g, 'b')
		.replace(/ll/g, 'y')
		.replace(/y/g, 'i')
		.replace(/h/g, '')
		.replace(/(.)\1+/g, (match, letter: string) => (/\d/.test(letter) ? match : letter))
}

function words(value: string | null | undefined): string[] {
	return normalize(value)
		.replace(/(\d)[.,](?=\d{3}\b)/g, '$1')
		.replace(/(\d+)k\b/g, (_, thousands: string) => `${Number(thousands) * 1000}`)
		.split(/[^a-z0-9]+/)
		.filter(Boolean)
		.map((word) => (/^\d+$/.test(word) ? word : sound(word)))
}

const GROUPS = SAME.map((group) => group.map(sound))
const IGNORED_SOUNDS = new Set([...IGNORED].map(sound))
const CHEAP_SOUNDS = new Set([...CHEAP].map(sound))
const LASTING_SOUNDS = new Set([...LASTING].map(sound))
const FRUIT_SOUNDS = GROUPS.filter((group) => group.some((word) => FRUITS.map(sound).includes(word))).flat()

/** Errores de tipeo entre dos palabras (letras de más, de menos, cambiadas o invertidas). */
function typos(a: string, b: string, limit: number): number {
	if (Math.abs(a.length - b.length) > limit) return limit + 1
	const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)]
	for (let i = 1; i <= a.length; i++) {
		rows[i] = [i]
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1
			rows[i][j] = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost)
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) rows[i][j] = Math.min(rows[i][j], rows[i - 2][j - 2] + 1)
		}
	}
	return rows[a.length][b.length]
}

const allowance = (word: string) => (/^\d+$/.test(word) || word.length < 4 ? 0 : word.length < 8 ? 1 : 2)

/** Una palabra buscada y todo lo que la satisface. */
function expand(token: string, vocabulary: Set<string>): string[] {
	const known = (word: string) => vocabulary.has(word) || GROUPS.some((group) => group.includes(word))
	let bases = [token]
	if (!known(token)) {
		const all = [...new Set([...vocabulary, ...GROUPS.flat()])]
		const starts = token.length >= 3 ? all.filter((word) => word.startsWith(token)) : []
		if (starts.length) bases = starts
		else {
			const limit = allowance(token)
			const near = limit ? all.map((word) => ({ word, distance: typos(token, word, limit) })).filter(({ distance }) => distance <= limit) : []
			const best = Math.min(...near.map(({ distance }) => distance))
			bases = near.filter(({ distance }) => distance === best).map(({ word }) => word)
		}
	}
	const related = bases.flatMap((base) => GROUPS.filter((group) => group.includes(base)).flat())
	const fruity = bases.some((base) => base === 'frutal' || base === 'fruta' || base === 'frutas') ? FRUIT_SOUNDS : []
	return [...new Set([...bases, ...related, ...fruity])]
}

interface Request {
	tokens: string[]
	maxPrice: number | null
	cheap: boolean
	lasting: boolean
}

function understand(query: string): Request {
	let text = normalize(query)
	let maxPrice: number | null = null
	text = text.replace(/(?:hasta|menos de|menor a|maximo|max|por)\s*(?:de\s*)?(?:s\/?\.?\s*)?(\d{1,4}(?:[.,]\d{1,2})?)(?!\s*(?:k\b|[.,]?\d|mil|caladas|puffs))(?:\s*soles)?/, (_, amount: string) => {
		maxPrice = Number(amount.replace(',', '.'))
		return ' '
	})
	const all = words(text)
	return {
		tokens: all.filter((word) => !IGNORED_SOUNDS.has(word) && !CHEAP_SOUNDS.has(word) && !LASTING_SOUNDS.has(word)),
		maxPrice,
		cheap: all.some((word) => CHEAP_SOUNDS.has(word)),
		lasting: all.some((word) => LASTING_SOUNDS.has(word)),
	}
}

/** Junta lo que se escribió separado: «geek bar» → «geekbar». */
function joinKnown(tokens: string[], vocabulary: Set<string>): string[] {
	const joined: string[] = []
	for (let i = 0; i < tokens.length; i++) {
		const pair = i + 1 < tokens.length ? sound(tokens[i] + tokens[i + 1]) : ''
		if (pair && vocabulary.has(pair)) {
			joined.push(pair)
			i++
		} else joined.push(tokens[i])
	}
	return joined
}

const withPairs = (list: string[]) => [...list, ...list.slice(1).map((word, i) => sound(list[i] + word))]

export function searchCatalog<T>(items: T[], query: string, toDoc: (item: T) => SearchDoc): SearchHit<T>[] {
	const request = understand(query)
	const entries = items.map((item, order) => {
		const doc = toDoc(item)
		return {
			item,
			order,
			doc,
			name: withPairs(words([doc.brand, doc.name].filter(Boolean).join(' '))),
			about: [doc.category, ...(doc.tags ?? [])].flatMap(words),
			flavors: doc.flavors.map((flavor) => withPairs(words(flavor.name))),
		}
	})
	const vocabulary = new Set(entries.flatMap(({ name, about, flavors }) => [...name, ...about, ...flavors.flat()]))
	const tokens = joinKnown(request.tokens, vocabulary)
	const wanted = tokens.map((token) => expand(token, vocabulary))
	const asksSomething = tokens.length > 0 || request.maxPrice !== null || request.cheap || request.lasting
	if (!asksSomething && !normalize(query)) return []

	const scored = entries
		.filter(({ doc }) => request.maxPrice === null || doc.price <= request.maxPrice)
		.map((entry) => {
			const base = wanted.map((options, i) => {
				const has = (list: string[]) => (list.includes(tokens[i]) ? 1 : options.some((option) => list.includes(option)) ? 0.9 : 0)
				return Math.max(has(entry.name) * 4, has(entry.about) * 2)
			})
			let best = { matched: base.filter(Boolean).length, score: base.reduce((sum, value) => sum + value, 0), flavor: null as number | null, inStock: entry.doc.hasStock }
			entry.flavors.forEach((list, index) => {
				const values = wanted.map((options, i) => Math.max(base[i], list.includes(tokens[i]) ? 3 : options.some((option) => list.includes(option)) ? 2.7 : 0))
				const candidate = { matched: values.filter(Boolean).length, score: values.reduce((sum, value) => sum + value, 0), flavor: index, inStock: entry.doc.flavors[index].inStock }
				const better =
					candidate.matched - best.matched || (best.flavor === null ? candidate.score - best.score : Number(candidate.inStock) - Number(best.inStock) || candidate.score - best.score)
				if (better > 0) best = candidate
			})
			return { ...entry, ...best }
		})
	const most = Math.max(0, ...scored.map(({ matched }) => matched))
	if (tokens.length && !most) return []
	return scored
		.filter(({ matched }) => !tokens.length || matched === most)
		.sort(
			(a, b) =>
				Number(b.inStock) - Number(a.inStock) ||
				(request.cheap ? a.doc.price - b.doc.price : 0) ||
				(request.lasting ? (b.doc.puffs ?? 0) - (a.doc.puffs ?? 0) : 0) ||
				b.score - a.score ||
				a.order - b.order
		)
		.map(({ item, flavor }) => ({ item, flavor }))
}

export interface SitePage {
	title: string
	detail: string
	href: string
}

const PAGES: Array<SitePage & { words: string }> = [
	{ title: 'Mis compras', detail: 'Estado y detalle de tus pedidos', href: '/mis-compras', words: 'pedido pedidos compra compras comprado seguimiento rastrear rastreo estado boleta comprobante historial llega llegar' },
	{ title: 'Mis premios', detail: 'Tu avance y lo que has ganado', href: '/mis-compras', words: 'premio premios recompensa puntos nivel cupon cupones regalo' },
	{ title: 'Envíos y entregas', detail: 'Costos, tiempos y envío gratis', href: '/terminos-y-condiciones#envios-entregas', words: 'envio envios entrega entregas delivery shalom provincia provincias lima gratis demora demoran tarda llega llegar' },
	{ title: 'Cómo pagar', detail: 'Pago con Yape paso a paso', href: '/terminos-y-condiciones#pagos', words: 'pago pagos pagar yape plin tarjeta transferencia efectivo qr' },
	{ title: 'Cambios y devoluciones', detail: 'Plazos y productos con falla', href: '/terminos-y-condiciones#cambios-devoluciones', words: 'cambio cambios cambiar devolucion devoluciones devolver garantia falla fallado malogrado reembolso cancelar' },
	{ title: 'Contacto', detail: 'Nuestros canales de atención', href: '/contacto', words: 'contacto whatsapp telefono numero correo atencion ayuda hablar persona direccion' },
	{ title: 'Promociones', detail: 'Ofertas y combos', href: '/tienda?filter=promociones', words: 'promocion promociones oferta ofertas descuento descuentos combo combos' },
	{ title: 'Merchandising', detail: 'Polos Sobrao', href: '/merchandising', words: 'polo polos merch merchandising camiseta ropa' },
	{ title: 'Tips Sobrao', detail: 'Guías y artículos', href: '/tips-sobrao', words: 'tips guia guias articulo articulos consejo consejos' },
	{ title: 'Nosotros', detail: 'Sobrao por dentro', href: '/nosotros', words: 'nosotros sobrao quienes empresa marca historia' },
	{ title: 'Iniciar sesión', detail: 'Entra a tu cuenta', href: '/iniciar-sesion', words: 'iniciar sesion entrar ingresar login cuenta' },
	{ title: 'Crear cuenta', detail: 'Regístrate en la tienda', href: '/registro', words: 'crear cuenta registro registrarme registrar' },
	{ title: 'Recuperar contraseña', detail: 'Si olvidaste tu clave', href: '/recuperar', words: 'recuperar contrasena clave password olvide' },
	{ title: 'Mi perfil', detail: 'Tus datos y direcciones', href: '/mi-perfil', words: 'perfil datos direccion direcciones' },
	{ title: 'Carrito', detail: 'Lo que vas a comprar', href: '/carrito', words: 'carrito carro bolsa' },
	{ title: 'Libro de reclamaciones', detail: 'Deja un reclamo o una queja', href: '/libro-de-reclamaciones', words: 'reclamo reclamos reclamaciones queja quejas libro denuncia' },
]
const PAGE_WORDS = PAGES.map((page) => ({ page: { title: page.title, detail: page.detail, href: page.href }, list: words(page.words) }))
const PAGE_VOCABULARY = new Set(PAGE_WORDS.flatMap(({ list }) => list))

/** Páginas que responden a lo escrito: «dónde está mi pedido» → Mis compras. */
export function searchPages(query: string, limit = 2): SitePage[] {
	const { tokens } = understand(query)
	const wanted = tokens.map((token) => {
		if (PAGE_VOCABULARY.has(token)) return [token]
		const starts = token.length >= 4 ? [...PAGE_VOCABULARY].filter((word) => word.startsWith(token)) : []
		if (starts.length) return starts
		const limitTypos = token.length >= 5 ? allowance(token) : 0
		return limitTypos ? [...PAGE_VOCABULARY].filter((word) => typos(token, word, limitTypos) <= limitTypos) : []
	})
	return PAGE_WORDS.map(({ page, list }) => ({ page, matched: wanted.filter((options) => options.some((option) => list.includes(option))).length }))
		.filter(({ matched }) => matched > 0)
		.sort((a, b) => b.matched - a.matched)
		.filter(({ matched }, _, all) => matched === all[0].matched)
		.slice(0, limit)
		.map(({ page }) => page)
}

export type FlavorFamily = 'frutal' | 'fresco' | 'bebida'

/** A qué tipo pertenece un sabor. Uno puede ser de varios, o de ninguno si no se reconoce. */
export function flavorFamilies(name: string): FlavorFamily[] {
	const list = words(name)
	const has = (options: string[]) => options.some((option) => list.includes(option))
	const group = (word: string) => GROUPS.filter((words) => words[0] === sound(word)).flat()
	return [
		...(has([...FRUIT_SOUNDS, 'beri']) ? (['frutal'] as const) : []),
		...(has([...group('menta'), ...group('frio')]) ? (['fresco'] as const) : []),
		...(has(group('gaseosa')) ? (['bebida'] as const) : []),
	]
}
