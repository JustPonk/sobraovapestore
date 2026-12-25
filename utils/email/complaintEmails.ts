import 'server-only'

import type { BusinessIdentity } from '@/utils/business'
import { RESPONSE_BUSINESS_DAYS, type ComplaintInput } from '@/utils/complaints'
import { formatPEN } from '@/utils/format'

import { escapeHtml, renderEmail } from './layout'
import { MAIL_ADMIN_TO, sendMail } from './mailer'

/** Copia de la hoja para el cliente y aviso al equipo. Devuelve si la copia del cliente salió. */
export async function sendComplaintEmails(code: string, date: string, input: ComplaintInput, business: BusinessIdentity): Promise<boolean> {
	const rows: Array<[string, string]> = [
		['Hoja de reclamación', code],
		['Fecha', date],
		['Proveedor', `${business.name} · RUC ${business.ruc} · ${business.address}`],
		['Tipo', input.kind === 'reclamo' ? 'Reclamo' : 'Queja'],
		['Consumidor', input.full_name],
		['Documento', `${input.document_type} ${input.document_number}`],
		['Domicilio', input.address],
		['Teléfono', input.phone],
		['Correo', input.email],
		...(input.guardian_name ? [['Padre, madre o apoderado', input.guardian_name] as [string, string]] : []),
		[input.item_type === 'producto' ? 'Producto' : 'Servicio', input.item_description],
		...(input.order_number ? [['Pedido', input.order_number] as [string, string]] : []),
		...(input.amount !== null ? [['Monto reclamado', formatPEN(input.amount)] as [string, string]] : []),
		['Detalle', input.detail],
		['Pedido del consumidor', input.request],
	]
	const table = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;font-size:14px">${rows
		.map(([label, value]) => `<tr><td style="padding:10px 0;border-top:1px solid #e2e8f0"><strong>${escapeHtml(label)}</strong><br>${escapeHtml(value).replace(/\n/g, '<br>')}</td></tr>`)
		.join('')}</table>`
	const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n')
	const intro = `Registramos tu ${input.kind}. Te responderemos por este correo en un plazo máximo de ${RESPONSE_BUSINESS_DAYS} días hábiles.`

	const [copy] = await Promise.all([
		sendMail({
			to: input.email,
			subject: `Copia de tu hoja de reclamación ${code}`,
			html: renderEmail({ preheader: intro, title: `Hoja de reclamación ${code}`, body: `<p style="margin:0">${escapeHtml(intro)}</p>${table}` }),
			text: `${intro}\n\n${text}`,
		}),
		sendMail({
			to: MAIL_ADMIN_TO,
			subject: `Nuevo ${input.kind === 'reclamo' ? 'reclamo' : 'registro de queja'} ${code}`,
			replyTo: input.email,
			html: renderEmail({
				preheader: `Responder en ${RESPONSE_BUSINESS_DAYS} días hábiles`,
				title: `Libro de Reclamaciones: ${code}`,
				body: `<p style="margin:0">Hay que responderlo en un plazo máximo de ${RESPONSE_BUSINESS_DAYS} días hábiles.</p>${table}`,
				cta: { label: 'Abrir reclamos', url: 'https://gestion.sobraostore.com/reclamos' },
			}),
			text,
		}),
	])
	return copy.ok
}
