/** Libro de Reclamaciones: reglas del formulario, compartidas entre la página, el servidor y las pruebas. */

export const RESPONSE_BUSINESS_DAYS = 15
export const DOCUMENT_TYPES = ['DNI', 'CE', 'Pasaporte', 'RUC'] as const

export interface ComplaintInput {
	kind: 'reclamo' | 'queja'
	full_name: string
	document_type: (typeof DOCUMENT_TYPES)[number]
	document_number: string
	address: string
	phone: string
	email: string
	guardian_name: string | null
	item_type: 'producto' | 'servicio'
	item_description: string
	order_number: string | null
	amount: number | null
	detail: string
	request: string
}

export type ComplaintErrors = Partial<Record<keyof ComplaintInput, string>>

const DOCUMENT_RULES: Record<string, { test: RegExp; message: string }> = {
	DNI: { test: /^\d{8}$/, message: 'El DNI tiene 8 números.' },
	RUC: { test: /^\d{11}$/, message: 'El RUC tiene 11 números.' },
	CE: { test: /^[A-Z0-9]{6,12}$/, message: 'Revisa el número de tu carné de extranjería.' },
	Pasaporte: { test: /^[A-Z0-9]{6,12}$/, message: 'Revisa el número de tu pasaporte.' },
}

/** Número de hoja correlativo: 7 de 2026 → LR-2026-000007. */
export function complaintCode(number: number, createdAt: string): string {
	const year = new Date(createdAt).toLocaleDateString('en-US', { timeZone: 'America/Lima', year: 'numeric' })
	return `LR-${year}-${String(number).padStart(6, '0')}`
}

export function parseComplaint(form: FormData): { data: ComplaintInput } | { errors: ComplaintErrors } {
	const read = (key: keyof ComplaintInput) => String(form.get(key) ?? '').replace(/\r\n/g, '\n').trim()
	const errors: ComplaintErrors = {}
	const text = (key: keyof ComplaintInput, min: number, max: number, message: string) => {
		const value = read(key)
		if (value.length < min) errors[key] = message
		else if (value.length > max) errors[key] = `Puedes escribir hasta ${max} letras.`
		return value
	}

	const kind = read('kind')
	if (kind !== 'reclamo' && kind !== 'queja') errors.kind = 'Elige si es un reclamo o una queja.'
	const itemType = read('item_type')
	if (itemType !== 'producto' && itemType !== 'servicio') errors.item_type = 'Elige producto o servicio.'

	const documentType = read('document_type')
	const documentNumber = read('document_number').replace(/[\s.-]/g, '').toUpperCase()
	const rule = DOCUMENT_RULES[documentType]
	if (!rule) errors.document_type = 'Elige tu tipo de documento.'
	else if (!rule.test.test(documentNumber)) errors.document_number = rule.message

	const email = read('email').toLowerCase()
	if (email.length > 160 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Revisa tu correo, por ejemplo nombre@gmail.com.'
	const phone = read('phone')
	if (phone.length > 20 || !/^\+?[\d\s()-]+$/.test(phone) || phone.replace(/\D/g, '').length < 6) errors.phone = 'Escribe un teléfono válido.'

	const rawAmount = read('amount').replace(/^S\/\.?\s*/i, '').replace(',', '.')
	const amount = rawAmount ? Number(rawAmount) : null
	if (amount !== null && (!/^\d+(\.\d{1,2})?$/.test(rawAmount) || amount > 99_999_999)) errors.amount = 'Escribe solo el monto, por ejemplo 89.90.'

	const data = {
		kind,
		full_name: text('full_name', 3, 120, 'Escribe tu nombre completo.'),
		document_type: documentType,
		document_number: documentNumber,
		address: text('address', 5, 200, 'Escribe tu domicilio.'),
		phone,
		email,
		guardian_name: text('guardian_name', 0, 120, '') || null,
		item_type: itemType,
		item_description: text('item_description', 3, 300, 'Indica qué producto o servicio fue.'),
		order_number: text('order_number', 0, 40, '') || null,
		amount,
		detail: text('detail', 10, 3000, 'Cuéntanos qué pasó, con al menos 10 letras.'),
		request: text('request', 5, 1500, 'Dinos qué solución pides.'),
	} as ComplaintInput

	return Object.keys(errors).length ? { errors } : { data }
}
