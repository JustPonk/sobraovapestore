import { formatPEN } from '@/utils/format'

import { escapeHtml, renderEmail, STORE_URL } from './layout'
import { MAIL_ADMIN_TO, sendMail } from './mailer'

export interface OrderEmailLine {
	name: string
	sku: string
	quantity: number
	lineTotal: number
}

export interface OrderEmailContext {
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
	const name = ctx.recipientName?.trim().split(/\s+/)[0] || 'hola'

	await sendMail({
		to: ctx.contactEmail,
		subject: `Recibimos tu pedido ${ctx.orderNumber}`,
		html: renderEmail({
			preheader: `Pedido ${ctx.orderNumber} por ${formatPEN(ctx.total)}: estamos verificando tu pago Yape.`,
			title: `¡Gracias por tu compra, ${name}!`,
			body: `<p style="margin:0 0 8px">Registramos tu pedido <strong>${escapeHtml(ctx.orderNumber)}</strong>. Estamos verificando tu pago Yape y te avisaremos por este correo apenas quede confirmado.</p>
				${itemsTable(ctx.items, ctx.total)}
				${deliveryBlock(ctx)}`,
			cta: { label: 'Ver mis compras', url: `${STORE_URL}/mis-compras` },
			footnote: 'Si no verificamos el pago en 2 horas, el pedido se cancela y el stock se libera. Si ya pagaste, escríbenos.',
		}),
		text: `Recibimos tu pedido ${ctx.orderNumber} por ${formatPEN(ctx.total)}. Estamos verificando tu pago Yape y te avisaremos por este correo. Mis compras: ${STORE_URL}/mis-compras`,
	})

	// Aviso interno: uno solo, al correo de la tienda (más los de settings.notification_emails si existen).
	const team = Array.from(new Set([MAIL_ADMIN_TO, ...ctx.teamEmails].map((e) => e.trim().toLowerCase()).filter(Boolean)))
	await sendMail({
		to: team,
		subject: `Nuevo pedido ${ctx.orderNumber} · ${formatPEN(ctx.total)}`,
		replyTo: ctx.contactEmail,
		html: renderEmail({
			preheader: `Yape por verificar · ${ctx.contactEmail}`,
			title: `Nuevo pedido ${ctx.orderNumber}`,
			body: `<p style="margin:0 0 4px"><strong>Cliente:</strong> ${escapeHtml(ctx.recipientName ?? '—')}</p>
				<p style="margin:0 0 4px"><strong>Correo:</strong> ${escapeHtml(ctx.contactEmail)}</p>
				${deliveryBlock(ctx)}
				${itemsTable(ctx.items, ctx.total)}
				<p style="margin:0">Verifica el pago Yape en el panel antes de 2 horas; después el pedido se cancela solo.</p>`,
			cta: { label: 'Abrir pedidos', url: 'https://gestion.sobraostore.com/pedidos' },
		}),
		text: `Nuevo pedido ${ctx.orderNumber} por ${formatPEN(ctx.total)}. Cliente: ${ctx.contactEmail}. Verifica el Yape en el panel antes de 2 horas.`,
	})
}
