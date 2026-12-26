import 'server-only'

import { sendNotification, WebPushError } from 'web-push'

import { formatPEN } from '@/utils/format'
import { createAdminClient } from '@/utils/supabase/admin'

export interface StaffPush {
	title: string
	body: string
	tag: string
	/** Página del panel que se abre al tocar el aviso. */
	url: string
}

/** Avisa de un pedido nuevo al equipo. */
export function sendOrderPush(order: { id: string; order_number: string; total: number }): Promise<void> {
	return sendStaffPush(
		{
			title: `Nuevo pedido · ${formatPEN(order.total)}`,
			body: `${order.order_number}. Tiene 2 horas para pagar; te avisamos cuando lo haga.`,
			tag: order.id,
			url: `/pedidos/${order.id}`,
		},
		2 * 60 * 60
	)
}

/**
 * Envía un aviso a los celulares del equipo que los activaron en el panel. No
 * incluyas nombre ni teléfono del cliente: se ve con la pantalla bloqueada.
 */
export async function sendStaffPush(push: StaffPush, ttlSeconds: number): Promise<void> {
	const admin = createAdminClient()
	const [config, subs, staff] = await Promise.all([
		admin.from('push_config').select('public_key,private_key').eq('id', 1).maybeSingle(),
		admin.from('push_subscriptions').select('id,user_id,endpoint,p256dh,auth'),
		admin.from('user_roles').select('user_id,role:role_id!inner(name)').in('role.name', ['admin', 'employee', 'logistics']),
	])
	const failed = config.error ?? subs.error ?? staff.error
	if (failed) throw new Error(failed.message)
	// Quien ya no es del equipo deja de recibir avisos.
	const staffIds = new Set((staff.data ?? []).map((r) => r.user_id))
	const targets = (subs.data ?? []).filter((s) => staffIds.has(s.user_id))
	if (!config.data || !targets.length) return

	const vapidDetails = {
		subject: 'https://sobraostore.com',
		publicKey: config.data.public_key as string,
		privateKey: config.data.private_key as string,
	}
	const payload = JSON.stringify(push)
	await Promise.all(
		targets.map(async (s) => {
			try {
				await sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, {
					vapidDetails,
					TTL: ttlSeconds,
					urgency: 'high',
					timeout: 5000,
				})
			} catch (error) {
				const status = error instanceof WebPushError ? error.statusCode : 0
				// El navegador anuló la suscripción: ya no sirve.
				if (status === 404 || status === 410) await admin.from('push_subscriptions').delete().eq('id', s.id)
				else console.warn('[push] aviso no enviado:', status || (error instanceof Error ? error.message : error))
			}
		})
	)
}
