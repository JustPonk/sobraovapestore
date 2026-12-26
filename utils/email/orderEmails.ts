import { formatPEN } from '@/utils/format'

import { PAY_HOURS, REVIEW_HOURS } from '@/utils/checkout'

import { escapeHtml, renderEmail, STORE_URL } from './layout'
import { MAIL_ADMIN_TO, sendMail } from './mailer'

export interface OrderEmailLine {
	name: string
	sku: string
	quantity: number
	lineTotal: number
}

export interface OrderEmailContext {
	orderId: string
	orderNumber: string
	total: number
	currency: string
	contactEmail: string
	recipientName: string | null
	phone: string | null
	addressLine: string | null
	reference: string | null
	items: OrderEmailLine[]
	teamEmails: string[]
}

function itemsTable(items: OrderEmailLine[], total: number): string {
	if (!items.length) return ''
	const rows = items
		.map(
			(it) => `<tr>
				<td style="padding:10px 0;border-top:1px solid #e2e8f0">${escapeHtml(it.name)}<br><span style="color:#94a3b8;font-size:12px">x${it.quantity}</span></td>
				<td style="padding:10px 0;border-top:1px solid #e2e8f0;text-align:right;white-space:nowrap">${escapeHtml(formatPEN(it.lineTotal))}</td>
			</tr>`
		)
		.join('')
	return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px">
		${rows}
		<tr><td style="padding:12px 0 0;border-top:2px solid #0f172a;font-weight:bold">Total</td>
		<td style="padding:12px 0 0;border-top:2px solid #0f172a;text-align:right;font-weight:bold">${escapeHtml(formatPEN(total))}</td></tr>
	</table>`
}

function deliveryBlock(ctx: OrderEmailContext): string {
	if (!ctx.addressLine) return ''
	return `<p style="margin:12px 0 4px"><strong>Entrega:</strong> ${escapeHtml(ctx.addressLine)}</p>
		${ctx.reference ? `<p style="margin:4px 0"><strong>Referencia:</strong> ${escapeHtml(ctx.reference)}</p>` : ''}
		${ctx.phone ? `<p style="margin:4px 0"><strong>Teléfono:</strong> ${escapeHtml(ctx.phone)}</p>` : ''}`
}

/**
 * Confirma al cliente que recibimos su pedido y avisa a la tienda (un solo correo
 * interno). Best-effort: nunca lanza para no romper el flujo de compra.
 */
export async function sendOrderEmails(ctx: OrderEmailContext): Promise<void> {
	const name = ctx.recipientName?.trim().split(/\s+/)[0]
	const payUrl = `${STORE_URL}/pedido/${ctx.orderId}`

	await sendMail({
		to: ctx.contactEmail,
		subject: `Tu pedido ${ctx.orderNumber}: falta el pago`,
		html: renderEmail({
			preheader: `Págalo con Yape: ${formatPEN(ctx.total)}. Lo guardamos por ${PAY_HOURS} horas.`,
			title: name ? `${name}, tu pedido está reservado` : 'Tu pedido está reservado',
			body: `<p style="margin:0 0 8px">Registramos tu pedido <strong>${escapeHtml(ctx.orderNumber)}</strong>. Lo guardamos por ${PAY_HOURS} horas. Paga <strong>${escapeHtml(formatPEN(ctx.total))}</strong> con Yape y toca «Ya pagué» en la página de tu pedido. Si ya lo hiciste, no tienes que hacer nada más.</p>
				${itemsTable(ctx.items, ctx.total)}
				${deliveryBlock(ctx)}`,
			cta: { label: 'Pagar o ver mi pedido', url: payUrl },
			footnote: `Si no nos avisas que pagaste en ${PAY_HOURS} horas, el pedido se cancela solo. Si ya pagaste y se canceló, escríbenos.`,
		}),
		text: `Recibimos tu pedido ${ctx.orderNumber} por ${formatPEN(ctx.total)}. Lo guardamos por ${PAY_HOURS} horas. Págalo con Yape y avísanos aquí: ${payUrl}`,
	})

	// Aviso interno: uno solo, al correo de la tienda (más los de settings.notification_emails si existen).
	const team = Array.from(new Set([MAIL_ADMIN_TO, ...ctx.teamEmails].map((e) => e.trim().toLowerCase()).filter(Boolean)))
	await sendMail({
		to: team,
		subject: `Nuevo pedido ${ctx.orderNumber} · ${formatPEN(ctx.total)}`,
		replyTo: ctx.contactEmail,
		html: renderEmail({
			preheader: `Por pagar con Yape · ${ctx.contactEmail}`,
			title: `Nuevo pedido ${ctx.orderNumber}`,
			body: `<p style="margin:0 0 4px"><strong>Cliente:</strong> ${escapeHtml(ctx.recipientName ?? '—')}</p>
				<p style="margin:0 0 4px"><strong>Correo:</strong> ${escapeHtml(ctx.contactEmail)}</p>
				${deliveryBlock(ctx)}
				${itemsTable(ctx.items, ctx.total)}
				<p style="margin:0">El cliente tiene ${PAY_HOURS} horas para pagar. Te llegará un aviso al panel cuando diga que ya pagó, y desde ahí tienes ${REVIEW_HOURS} horas para aprobarlo.</p>`,
			cta: { label: 'Abrir pedidos', url: 'https://gestion.sobraostore.com/pedidos' },
		}),
		text: `Nuevo pedido ${ctx.orderNumber} por ${formatPEN(ctx.total)}. Cliente: ${ctx.contactEmail}. Tiene ${PAY_HOURS} horas para pagar.`,
	})
}
