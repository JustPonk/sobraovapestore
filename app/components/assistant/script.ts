import type { AssistantOption } from '@/utils/assistant'
import { FREE_SHIPPING_FROM, SHIPPING_LIMA, SHIPPING_PROVINCE } from '@/utils/shipping'

export const WHATSAPP_DEFAULT = 'Hola, tengo una consulta sobre la tienda.'
export const NICOTINE_NOTICE = 'Prohibida su venta a menores de 18 años. Este producto contiene nicotina, una sustancia adictiva. Las caladas son una estimación.'

/** A dónde lleva el chat y qué señala al llegar. */
export interface Destination {
	/** Sin dirección: se queda en la página actual. */
	href?: string
	/** Elemento que se marca con un borde. */
	target?: string
}

export const FAQ: Array<{ question: string; answer: string; to: Destination }> = [
	{
		question: '¿Cuánto cuesta el envío?',
		answer: `S/ ${SHIPPING_LIMA} dentro del departamento de Lima y S/ ${SHIPPING_PROVINCE} al resto del Perú, con Shalom. Se paga aparte del pedido. Desde S/ ${FREE_SHIPPING_FROM} en productos, el envío es gratis.`,
		to: { href: '/terminos-y-condiciones#envios-entregas', target: '#envios-entregas' },
	},
	{
		question: '¿Cuánto demora en llegar?',
		answer: 'Desde que se despacha, entre 24 y 72 horas hábiles en Lima Metropolitana y de 3 a 7 días hábiles en provincias. Son tiempos estimados.',
		to: { href: '/terminos-y-condiciones#envios-entregas', target: '#envios-entregas' },
	},
	{
		question: '¿Cómo pago?',
		answer: 'Con Yape. Generas tu pedido y lo guardamos 2 horas. Ahí ves el QR, el número y el monto exacto. Cuando pagues, toca «Ya pagué» y nuestro equipo lo confirma.',
		to: { href: '/terminos-y-condiciones#pagos', target: '#pagos' },
	},
	{
		question: '¿Puedo cambiar o devolver?',
		answer: 'Si llegó con falla, escríbenos con fotos o video, de preferencia en las primeras 48 horas hábiles: lo reparamos, lo cambiamos o te devolvemos el dinero. Si cambiaste de opinión, tienes 7 días y debe estar sin abrir ni usar.',
		to: { href: '/terminos-y-condiciones#cambios-devoluciones', target: '#cambios-devoluciones' },
	},
]

export interface TourStep extends Destination {
	text: string
}

export const productHref = (option: AssistantOption) => `/producto/${encodeURIComponent(option.slug)}?sabor=${option.variantId}`

/** Cómo comprar desde la ficha de un producto. */
export const buyingSteps = (href?: string): TourStep[] => [
	{ href, target: '[data-tour="sabores"]', text: 'Aquí eliges el sabor. Los agotados salen marcados y no se pueden escoger.' },
	{ href, target: '[data-tour="comprar"]', text: '«Agregar al carrito» lo guarda para que sigas mirando. «Comprar ahora» te lleva directo a tu carrito.' },
	{ target: 'a[href="/carrito"]', text: 'Lo que agregues queda aquí, en tu carrito. Desde ahí pones tus datos y generas el pedido.' },
	{ text: 'Al final pagas con Yape: verás el QR, el número y el monto exacto. Tocas «Ya pagué» y listo: nosotros lo revisamos y preparamos tu envío.' },
]

/** Paseo completo por la tienda. */
export const storeSteps = (product?: AssistantOption): TourStep[] => [
	{ href: '/tienda', target: '[data-tour="producto"]', text: 'Esta es la tienda. Cada tarjeta es un producto con su precio de hoy; tócala para ver el detalle.' },
	{ href: '/tienda', target: '[data-tour="categorias"]', text: 'Con estas categorías ves solo lo que te interesa: promociones, desechables, pods y más.' },
	{ href: '/tienda', target: '[data-tour="buscar"]', text: '¿Ya sabes qué quieres? Búscalo aquí. Entiende sabores, precios y hasta errores al escribir.' },
	...(product ? buyingSteps(productHref(product)) : buyingSteps().slice(2)),
]
