'use server'

import { REVIEW_HOURS } from '@/utils/checkout'
import { formatPEN } from '@/utils/format'
import { sendStaffPush } from '@/utils/push/orderPush'
import { createAdminClient } from '@/utils/supabase/admin'

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

/**
 * El cliente avisa que ya pagó. No aprueba nada: detiene el plazo de 2 horas y
 * le dice al equipo que revise su Yape. Quien tiene el enlace del pedido puede avisar.
 */
export async function reportPayment(orderId: string): Promise<{ ok: boolean; message?: string }> {
	if (!UUID.test(orderId)) return { ok: false, message: 'No encontramos este pedido.' }
	const admin = createAdminClient()
	const { data: order } = await admin.from('orders').select('id, order_number, total, status').eq('id', orderId).maybeSingle()
	if (!order) return { ok: false, message: 'No encontramos este pedido.' }
	if (order.status !== 'pending') return { ok: true }

	// Solo el primer aviso cuenta: repetirlo no alarga el plazo ni vuelve a notificar.
	const { data: updated, error } = await admin
		.from('payments')
		.update({ reported_at: new Date().toISOString() })
		.eq('order_id', order.id)
		.eq('status', 'pending')
		.is('reported_at', null)
		.select('id')
	if (error) {
		console.error('[pedido] aviso de pago', error.message)
		return { ok: false, message: 'No pudimos registrar tu aviso. Inténtalo otra vez o escríbenos por WhatsApp.' }
	}
	if (!updated.length) return { ok: true }

	const total = formatPEN(Number(order.total) || 0)
	const { data: role } = await admin.from('roles').select('id').eq('name', 'admin').limit(1).maybeSingle()
	const results = await Promise.allSettled([
		role
			? admin.from('notifications').insert({
					target_role_id: role.id,
					target_user_id: null,
					type: 'order_update',
					title: 'El cliente avisó que ya pagó',
					message: `Revisa tu Yape: pedido ${order.order_number} por ${total}. Tienes ${REVIEW_HOURS} horas para aprobarlo.`,
					data: { order_id: order.id, channel: 'web', kind: 'yape_reported' },
				})
			: null,
		sendStaffPush(
			{
				title: `Ya pagaron ${total}`,
				body: `${order.order_number}. Revisa tu Yape y aprueba el pedido.`,
				tag: order.id,
				url: `/pedidos/${order.id}`,
			},
			REVIEW_HOURS * 60 * 60
		),
	])
	for (const result of results) if (result.status === 'rejected') console.warn('[pedido] aviso al equipo', result.reason)
	return { ok: true }
}
