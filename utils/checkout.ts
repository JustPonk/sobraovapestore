/** Horas que se guarda un pedido sin pagar. Igual que release_unpaid_orders en la base de datos. */
export const PAY_HOURS = 2
/** Horas que tiene el equipo para verificar desde que el cliente avisa «Ya pagué». */
export const REVIEW_HOURS = 24

/** Nombre que muestra Yape al escanear el QR de la tienda (public/yape-qr.png). */
export const YAPE_NAME = 'Jeferson Pen'

export interface ContactData {
	email: string
	phone: string
	full_name: string
	department: string
	province: string
	district: string
	line1: string
	reference: string
}

export type CheckoutField = Exclude<keyof ContactData, 'reference'> | 'terms' | 'privacy'

/** En el orden en que aparecen en la pantalla. */
export const CHECKOUT_FIELDS: CheckoutField[] = ['email', 'phone', 'full_name', 'department', 'province', 'district', 'line1', 'terms', 'privacy']

export function isValidEmail(value: string | null | undefined): boolean {
	const email = (value ?? '').trim()
	return email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/** Celular peruano en 9 dígitos, o null. Acepta espacios, guiones y +51. */
export function normalizePhone(value: string | null | undefined): string | null {
	const digits = (value ?? '').replace(/\D/g, '')
	const local = digits.length === 11 && digits.startsWith('51') ? digits.slice(2) : digits
	return /^9\d{8}$/.test(local) ? local : null
}

/** Qué falta o está mal, con el texto que lee la persona. */
export function checkoutErrors(data: ContactData, consent: { terms: boolean; privacy: boolean } | null): Partial<Record<CheckoutField, string>> {
	const errors: Partial<Record<CheckoutField, string>> = {}
	if (!isValidEmail(data.email)) errors.email = data.email.trim() ? 'Revisa el correo, parece incompleto.' : 'Escribe tu correo.'
	if (!normalizePhone(data.phone)) errors.phone = data.phone.trim() ? 'Debe tener 9 dígitos y empezar con 9.' : 'Escribe tu celular.'
	if (!data.full_name.trim()) errors.full_name = 'Escribe el nombre de quien recibe.'
	if (!data.department.trim()) errors.department = 'Elige el departamento.'
	if (!data.province.trim()) errors.province = 'Elige la provincia.'
	if (!data.district.trim()) errors.district = 'Elige el distrito.'
	if (!data.line1.trim()) errors.line1 = 'Escribe la calle y el número.'
	if (consent && !consent.terms) errors.terms = 'Acepta los Términos para seguir.'
	if (consent && !consent.privacy) errors.privacy = 'Acepta la Política de Privacidad para seguir.'
	return errors
}

export type PaymentStage = 'por-pagar' | 'en-revision' | 'confirmado' | 'cancelado'

/** En qué va el pago, según el estado del pedido y si el cliente ya avisó. */
export function paymentStage(status: string, reported: boolean): PaymentStage {
	if (status === 'cancelled' || status === 'refunded') return 'cancelado'
	if (status !== 'pending') return 'confirmado'
	return reported ? 'en-revision' : 'por-pagar'
}

/** Inicio del número de pedido, con el día de Lima: «SV-20261225-». El sistema numera igual. */
export function orderPrefix(now: Date): string {
	return `SV-${now.toLocaleDateString('en-CA', { timeZone: 'America/Lima' }).replaceAll('-', '')}-`
}

/** Número que sigue al último usado ese día. */
export function nextOrderNumber(prefix: string, last: string | null | undefined): string {
	const used = last?.startsWith(prefix) ? Number(last.slice(prefix.length)) || 0 : 0
	return prefix + String(used + 1).padStart(5, '0')
}
