import 'server-only'

import { resolveLook, type Look, type LookRow } from '@/utils/looks'
import { COUNTED_STATUSES } from '@/utils/reviews'
import { createAdminClient } from '@/utils/supabase/admin'

export const PHOTO_BUCKET = 'avatares'

export type ProfileLook = Look & {
	/** Total que cuenta para desbloquear. No enviarlo a páginas públicas. */
	spent: number
	photoPath: string | null
	photoUrl: string | null
}

/** Título, marco y foto de cada cliente, según lo gastado y lo que eligió. */
export async function getLooks(userIds: string[]): Promise<Map<string, ProfileLook>> {
	const ids = [...new Set(userIds)]
	if (!ids.length) return new Map()
	const admin = createAdminClient()
	const [orders, looks] = await Promise.all([
		admin.from('orders').select('user_id, total').in('user_id', ids).in('status', COUNTED_STATUSES),
		admin.from('profile_looks').select('user_id, title, title_top, frame, frame_top, picture, photo_path').in('user_id', ids),
	])
	const error = orders.error ?? looks.error
	if (error) throw new Error(`No se pudo leer el perfil: ${error.message}`)

	const spent = new Map<string, number>()
	for (const order of orders.data ?? []) spent.set(order.user_id, (spent.get(order.user_id) ?? 0) + (Number(order.total) || 0))
	const rows = new Map((looks.data ?? []).map((row) => [row.user_id as string, row as LookRow]))

	return new Map(
		ids.map((id) => {
			const row = rows.get(id) ?? null
			const photoPath = row?.photo_path ?? null
			const photoUrl = photoPath ? admin.storage.from(PHOTO_BUCKET).getPublicUrl(photoPath).data.publicUrl : null
			// Redondeado a céntimos: 149.999… por la suma no debe bloquear nada.
			const total = Math.round((spent.get(id) ?? 0) * 100) / 100
			return [id, { ...resolveLook(total, row, photoUrl), spent: total, photoPath, photoUrl }]
		})
	)
}
