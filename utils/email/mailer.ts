import 'server-only'

import nodemailer, { type Transporter } from 'nodemailer'

/**
 * Envío por el correo de Hostinger (admin@sobraostore.com) vía SMTP.
 * Variables: SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS; opcionales MAIL_FROM,
 * MAIL_REPLY_TO y MAIL_ADMIN_TO (avisos internos de pedidos nuevos).
 */
export const MAIL_FROM = process.env.MAIL_FROM?.trim() || 'Sobrao Vape Store <admin@sobraostore.com>'
export const MAIL_REPLY_TO = process.env.MAIL_REPLY_TO?.trim() || 'admin@sobraostore.com'
export const MAIL_ADMIN_TO = process.env.MAIL_ADMIN_TO?.trim() || 'admin@sobraostore.com'

export interface SendMailInput {
	to: string | string[]
	subject: string
	html: string
	text: string
	replyTo?: string
}

let transporter: Transporter | null = null

function getTransporter(): Transporter | null {
	const host = process.env.SMTP_HOST?.trim()
	const user = process.env.SMTP_USER?.trim()
	const pass = process.env.SMTP_PASS
	if (!host || !user || !pass) return null
	if (!transporter) {
		const port = Number(process.env.SMTP_PORT ?? 465) || 465
		transporter = nodemailer.createTransport({
			host,
			port,
			secure: port === 465,
			auth: { user, pass },
			connectionTimeout: 10_000,
			greetingTimeout: 10_000,
			socketTimeout: 15_000,
		})
	}
	return transporter
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Envía un correo transaccional. Sin credenciales SMTP se omite sin romper el
 * flujo (compra, aprobación de pago, etc.).
 */
export async function sendMail(input: SendMailInput): Promise<{ ok: boolean; skipped?: boolean; error?: string }> {
	const to = (Array.isArray(input.to) ? input.to : [input.to]).map((e) => e.trim()).filter((e) => EMAIL_RE.test(e))
	if (!to.length) return { ok: false, skipped: true }
	const smtp = getTransporter()
	if (!smtp) {
		console.warn('[mailer] SMTP no configurado: correo omitido.')
		return { ok: false, skipped: true }
	}
	try {
		await smtp.sendMail({
			from: MAIL_FROM,
			to,
			replyTo: input.replyTo ?? MAIL_REPLY_TO,
			subject: input.subject,
			html: input.html,
			text: input.text,
		})
		return { ok: true }
	} catch (error) {
		const message = error instanceof Error ? error.message : String(error)
		console.error('[mailer] no se pudo enviar el correo:', message)
		return { ok: false, error: message }
	}
}
