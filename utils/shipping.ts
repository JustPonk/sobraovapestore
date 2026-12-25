/** Envío gratis para cualquier pedido que llegue a este monto en productos. */
export const FREE_SHIPPING_FROM = 250

/** Tarifas de Shalom que se muestran al cliente; se pagan aparte del pedido. */
export const SHIPPING_LIMA = 10
export const SHIPPING_PROVINCE = 15

/** Nota que ve el equipo en el pedido. */
export const FREE_SHIPPING_NOTE = `[Envío gratis: pedido desde S/ ${FREE_SHIPPING_FROM}]`

/**
 * Avance hacia el envío gratis. Cuenta lo que se paga por los productos, con
 * las ofertas de la tienda ya aplicadas y antes del cupón: así usar un cupón
 * no hace perder el envío gratis.
 */
export function freeShipping(goods: number) {
	const amount = Math.round(Math.max(0, goods) * 100) / 100
	const missing = Math.max(0, Math.round((FREE_SHIPPING_FROM - amount) * 100) / 100)
	return { free: missing === 0, missing, percent: Math.min(100, (amount / FREE_SHIPPING_FROM) * 100) }
}

/** ¿El pedido guardado salió con envío gratis (por monto o por cupón)? */
export function hasFreeShippingNote(notes: string | null | undefined): boolean {
	return /^\[(Envío gratis:|Cupón \S+: envío gratis\])/.test(notes ?? '')
}
