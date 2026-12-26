import { isValidEmail, normalizePhone, PAY_HOURS } from '@/utils/checkout'

import type { TourStep } from './script'

export type PurchaseStage = 'datos' | 'revisar' | 'pagar'

/** Paso de la compra que está en pantalla, o null fuera de ella. */
export const purchaseStage = () => (document.querySelector<HTMLElement>('[data-compra]')?.dataset.compra as PurchaseStage | undefined) ?? null

export const PURCHASE_INTRO: Record<PurchaseStage, { text: string; label: string }> = {
	datos: { text: '¿Te ayudo a completar tus datos? Te muestro lo que falta.', label: 'Sí, muéstrame' },
	revisar: { text: 'Ya casi. ¿Revisamos juntos antes de generar tu pedido?', label: 'Sí, revisemos' },
	pagar: { text: 'Tu pedido ya está reservado. ¿Te explico cómo pagarlo con Yape?', label: 'Sí, explícame' },
}

const FIELD_HELP: Record<string, string> = {
	email: 'Aquí va tu correo. Ahí te llega el enlace para pagar y ver tu pedido.',
	phone: 'Tu celular, con sus 9 dígitos. Lo usamos para coordinar la entrega.',
	full_name: 'El nombre completo de quien va a recibir el pedido.',
	department: 'Elige tu departamento. De eso depende el costo del envío.',
	province: 'Ahora la provincia.',
	district: 'Y el distrito.',
	line1: 'La dirección: calle, número y, si tienes, departamento o lote.',
	terms: 'Lee los Términos y márcalos si estás de acuerdo.',
	privacy: 'Lo mismo con la Política de Privacidad.',
}

/** Primer dato que falta en el formulario y cómo explicarlo. */
export function missingField(): { name: string; element: HTMLElement; step: TourStep } | null {
	for (const element of document.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-compra] [data-campo]')) {
		const name = element.dataset.campo ?? ''
		const box = element instanceof HTMLInputElement && element.type === 'checkbox'
		const filled = box ? element.checked : name === 'email' ? isValidEmail(element.value) : name === 'phone' ? Boolean(normalizePhone(element.value)) : Boolean(element.value.trim())
		if (filled) continue
		return { name, element, step: { target: box ? `label:has(#${element.id})` : `#${element.id}`, text: FIELD_HELP[name] ?? 'Falta este dato.' } }
	}
	return null
}

export const FORM_READY: TourStep = { target: '[data-tour="seguir"]', text: 'Ya está todo. Toca «Revisar mi pedido»; todavía no pagas nada.' }

export const reviewSteps: TourStep[] = [
	{ target: '[data-tour="entrega"]', text: 'Revisa bien la dirección y el celular. Si algo está mal, toca «Corregir datos».' },
	{ target: '[data-tour="total"]', text: 'Esto es lo que pagas por Yape. El envío va aparte, salvo que diga «Gratis».' },
	{ target: '[data-tour="seguir"]', text: `Al generar el pedido apartamos tus productos por ${PAY_HOURS} horas y te mostramos cómo pagar.` },
]

export const paySteps: TourStep[] = [
	{ target: '[data-tour="monto"]', text: 'Este es el monto exacto. Cópialo para no equivocarte.' },
	{ target: '[data-tour="numero"], [data-tour="qr"]', text: '¿Estás en tu celular? Copia el número y yapea ahí. Desde otra pantalla, escanea el QR.' },
	{ target: '[data-tour="nombre"]', text: 'Antes de confirmar, revisa que Yape muestre este nombre.' },
	{ target: '[data-tour="ya-pague"]', text: 'Cuando termines, vuelve y toca «Ya pagué». Así tu pedido no se cancela mientras lo verificamos.' },
]
