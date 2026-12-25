'use server'

import { randomUUID } from 'node:crypto'
import { refresh } from 'next/cache'
import sharp from 'sharp'

import { AVATARS, AVATAR_AMOUNT, FRAMES, PHOTO_AMOUNT, topFrame, topTitle } from '@/utils/looks'
import { PHOTO_BUCKET, getLooks } from '@/utils/looksData'
import { BUYER_TITLES } from '@/utils/reviews'
import { createAdminClient } from '@/utils/supabase/admin'
import { createClient } from '@/utils/supabase/server'

export type LookState = { ok: boolean; message: string }

const MAX_PHOTO_BYTES = 900 * 1024
const SESSION_ENDED: LookState = { ok: false, message: 'Tu sesión terminó. Vuelve a iniciar sesión.' }
const FAILED: LookState = { ok: false, message: 'No se pudo guardar. Inténtalo de nuevo.' }

// La identidad y lo gastado se leen aquí: el navegador solo dice qué quiere mostrar.
async function currentLook() {
	const { data } = await (await createClient()).auth.getUser()
	if (!data.user) return null
	const look = (await getLooks([data.user.id])).get(data.user.id)
	return look ? { userId: data.user.id, look } : null
}

async function save(userId: string, values: Record<string, string | null>) {
	const { error } = await createAdminClient()
		.from('profile_looks')
		.upsert({ user_id: userId, ...values, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
	if (error) throw new Error(error.message)
}

export async function chooseLook(field: 'title' | 'frame' | 'picture', value: string): Promise<LookState> {
	try {
		const current = await currentLook()
		if (!current) return SESSION_ENDED
		const { userId, look } = current
		let allowed = false
		if (field === 'title') allowed = BUYER_TITLES.some((item) => item.id === value && look.spent >= item.from)
		else if (field === 'frame') allowed = FRAMES.some((item) => item.id === value && look.spent >= item.from)
		else if (field === 'picture') {
			allowed =
				value === 'inicial' ||
				(value === 'foto' && Boolean(look.photoPath) && look.spent >= PHOTO_AMOUNT) ||
				(look.spent >= AVATAR_AMOUNT && AVATARS.some((item) => item.id === value))
		}
		if (!allowed) return { ok: false, message: 'Todavía no desbloqueaste esa opción.' }
		if (field === 'title') await save(userId, { title: value, title_top: topTitle(look.spent) })
		else if (field === 'frame') await save(userId, { frame: value, frame_top: topFrame(look.spent) })
		else await save(userId, { picture: value })
	} catch (error) {
		console.error('[chooseLook]', error)
		return FAILED
	}
	refresh()
	return { ok: true, message: 'Guardado.' }
}

export async function uploadPhoto(formData: FormData): Promise<LookState> {
	try {
		const current = await currentLook()
		if (!current) return SESSION_ENDED
		const { userId, look } = current
		if (look.spent < PHOTO_AMOUNT) return { ok: false, message: 'Todavía no desbloqueaste tu foto de perfil.' }
		const file = formData.get('photo')
		if (!(file instanceof File) || !file.size || file.size > MAX_PHOTO_BYTES) {
			return { ok: false, message: 'No pudimos leer esa foto. Prueba con otra.' }
		}
		// Se vuelve a crear la imagen: así no queda la ubicación ni nada oculto del archivo original.
		const photo = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 4_000_000 })
			.rotate()
			.resize(320, 320, { fit: 'cover' })
			.webp({ quality: 82 })
			.toBuffer()
			.catch(() => null)
		if (!photo) return { ok: false, message: 'No pudimos leer esa foto. Prueba con otra.' }

		const bucket = createAdminClient().storage.from(PHOTO_BUCKET)
		const path = `${randomUUID()}.webp`
		const uploaded = await bucket.upload(path, photo, { contentType: 'image/webp', cacheControl: '3600' })
		if (uploaded.error) throw new Error(uploaded.error.message)
		try {
			await save(userId, { photo_path: path, picture: 'foto' })
		} catch (error) {
			await bucket.remove([path])
			throw error
		}
		if (look.photoPath) await bucket.remove([look.photoPath])
	} catch (error) {
		console.error('[uploadPhoto]', error)
		return FAILED
	}
	refresh()
	return { ok: true, message: 'Tu foto ya está en tu perfil.' }
}

export async function deletePhoto(): Promise<LookState> {
	try {
		const current = await currentLook()
		if (!current) return SESSION_ENDED
		const { userId, look } = current
		if (look.photoPath) {
			const { error } = await createAdminClient().storage.from(PHOTO_BUCKET).remove([look.photoPath])
			if (error) throw new Error(error.message)
			await save(userId, { photo_path: null, ...(look.picture.kind === 'foto' ? { picture: null } : {}) })
		}
	} catch (error) {
		console.error('[deletePhoto]', error)
		return FAILED
	}
	refresh()
	return { ok: true, message: 'Borramos tu foto.' }
}
