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
		answer: 'Con Yape. Al generar tu pedido ves la cuenta y el QR, pagas el monto exacto y adjuntas tu comprobante. Nuestro equipo lo revisa y confirma tu pago.',
		to: { href: '/terminos-y-condiciones#pagos', target: '#pagos' },
	},
	{
		question: '¿Puedo cambiar o devolver?',
		answer: 'Tienes 7 días desde que lo recibes si está sin uso, con su empaque y sellos intactos. Si llegó con falla de fábrica, avísanos dentro de las primeras 48 horas hábiles con fotos y video.',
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
	{ text: 'Al final pagas con Yape: verás el QR y el monto exacto, y adjuntas tu comprobante. ¡Y listo! Nosotros lo revisamos y preparamos tu envío.' },
]

/** Paseo completo por la tienda. */
export const storeSteps = (product?: AssistantOption): TourStep[] => [
	{ href: '/tienda', target: '[data-tour="producto"]', text: 'Esta es la tienda. Cada tarjeta es un producto con su precio de hoy; tócala para ver el detalle.' },
	{ href: '/tienda', target: '[data-tour="categorias"]', text: 'Con estas categorías ves solo lo que te interesa: promociones, desechables, pods y más.' },
	{ href: '/tienda', target: '[data-tour="buscar"]', text: '¿Ya sabes qué quieres? Búscalo aquí. Entiende sabores, precios y hasta errores al escribir.' },
	...(product ? buyingSteps(productHref(product)) : buyingSteps().slice(2)),
]
