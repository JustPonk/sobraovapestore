import type { Destination } from './script'

const pause = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms))

const isShown = (element: HTMLElement) => {
	const box = element.getBoundingClientRect()
	return box.width > 0 && box.height > 0 && element.checkVisibility({ opacityProperty: true, visibilityProperty: true })
}

/** El elemento visible que pide el paso; si puede, uno que el chat no tape. */
function find(selector: string, panel: HTMLElement | null): HTMLElement | null {
	const shown = [...document.querySelectorAll<HTMLElement>(selector)].filter(isShown)
	const edge = panel?.getBoundingClientRect().right ?? 0
	return shown.find((element) => element.getBoundingClientRect().left >= edge) ?? shown[0] ?? null
}

const here = () => window.location.pathname + window.location.search

/** Va a la página, espera a que cargue y devuelve lo que hay que señalar. */
export async function travel({ href, target }: Destination, push: (href: string) => void, panel: HTMLElement | null): Promise<HTMLElement | null> {
	const start = here()
	const goal = href?.split('#')[0]
	const moves = Boolean(goal && goal !== start)
	if (href && moves) push(href)

	// Algunas páginas redirigen (Mis compras pide iniciar sesión): basta con haber salido.
	for (let waited = 0; moves && here() === start && waited < 10000; waited += 100) await pause(100)
	if (!target) {
		await pause(moves ? 500 : 0)
		return null
	}
	let element = find(target, panel)
	for (let waited = 0; !element && waited < 6000; waited += 150) {
		await pause(150)
		element = find(target, panel)
	}
	// La tienda vuelve arriba al montarse: se deja que termine antes de mover la página.
	if (moves) {
		await pause(450)
		element = find(target, panel)
	}
	return element
}

/** Lleva el elemento a la zona libre, entre el menú y el chat. */
export function reveal(element: HTMLElement, panel: HTMLElement | null) {
	const box = element.getBoundingClientRect()
	const chat = panel?.getBoundingClientRect()
	const covered = chat && box.left < chat.right && box.right > chat.left
	const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sobrao-navbar-height')) || 64
	const inHeader = Boolean(element.closest('header, nav')) || getComputedStyle(element).position === 'fixed'
	if (inHeader) return
	const top = nav + 76
	const bottom = (covered ? chat.top : window.innerHeight) - 20
	if (box.top >= top && box.bottom <= bottom) return
	const room = bottom - top
	const offset = box.height < room ? top + (room - box.height) / 2 : top
	const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
	window.scrollTo({ top: window.scrollY + box.top - offset, behavior: calm ? 'instant' : 'smooth' })
}
