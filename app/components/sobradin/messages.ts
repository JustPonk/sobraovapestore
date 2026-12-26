/** Lo que dice Sobradín en su esquina, según la página. Frases cortas: duran poco. */
const BY_PAGE: Array<[string, string[]]> = [
	['/producto/', ['¿Te explico cómo comprar?', '¿Dudas con el sabor?']],
	['/combo/', ['¿Te ayudo con el combo?']],
	['/tienda', ['¿Te ayudo a elegir?', '¿Qué sabor buscas?']],
	['/carrito', ['¿Dudas con el envío?', 'Se paga con Yape']],
	['/mis-compras', ['¿Te ayudo con tu pedido?']],
	['/terminos', ['¿Dudas con envíos o pagos?']],
]

export function petMessage(pathname: string, turn: number): string {
	const list = BY_PAGE.find(([path]) => pathname.startsWith(path))?.[1] ?? ['¿Te ayudo?', '¿Hablamos por WhatsApp?', '¿Te muestro la tienda?']
	return list[turn % list.length]
}

/** Páginas donde se está comprando: ahí solo habla si la persona se detiene. */
export const isBuying = (pathname: string) => /^\/(checkout|pedido)(\/|$)/.test(pathname)

/** Ayuda cuando alguien se queda quieto en un paso de la compra. */
export const STALLED: Record<string, string> = {
	datos: '¿Te ayudo con tus datos?',
	revisar: '¿Todo bien con tu pedido?',
	pagar: '¿Te explico cómo pagar?',
}
