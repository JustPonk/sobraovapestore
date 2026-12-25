import { BUYER_TITLES, type BuyerTitle, type BuyerTitleId } from './reviews.ts'

/**
 * Cosméticos del perfil. Dependen del total gastado desde siempre: se ganan una
 * vez y no se reinician con las vueltas de los premios.
 */
export const AVATAR_AMOUNT = 50
export const PHOTO_AMOUNT = 150

export type FrameId = 'ninguno' | 'color' | 'animado' | 'dorado'
export const FRAMES: Array<{ id: FrameId; label: string; from: number }> = [
	{ id: 'ninguno', label: 'Sin marco', from: 0 },
	{ id: 'color', label: 'Marco de color', from: 250 },
	{ id: 'animado', label: 'Marco animado', from: 400 },
	{ id: 'dorado', label: 'Marco dorado', from: 500 },
]

export type AvatarId = 'nube' | 'estrella' | 'rayo' | 'llama' | 'fantasma' | 'diamante'
export const AVATARS: Array<{ id: AvatarId; label: string }> = [
	{ id: 'nube', label: 'Nube' },
	{ id: 'estrella', label: 'Estrella' },
	{ id: 'rayo', label: 'Rayo' },
	{ id: 'llama', label: 'Llama' },
	{ id: 'fantasma', label: 'Fantasma' },
	{ id: 'diamante', label: 'Diamante' },
]

/** Lo que se desbloquea entre un premio y otro, para la barra de «Mis compras». */
export const COSMETICS = [
	{ amount: AVATAR_AMOUNT, label: 'Avatares Sobrao' },
	{ amount: PHOTO_AMOUNT, label: 'Título VIP y tu foto de perfil' },
	{ amount: 250, label: 'Marco de color' },
	{ amount: 300, label: 'Título Magnate' },
	{ amount: 400, label: 'Marco animado' },
	{ amount: 500, label: 'Título Leyenda y marco dorado' },
]

/** La fila de `profile_looks`; todo vacío si el cliente nunca eligió nada. */
export type LookRow = {
	title: string | null
	title_top: string | null
	frame: string | null
	frame_top: string | null
	picture: string | null
	photo_path: string | null
}

export type Picture = { kind: 'inicial' } | { kind: 'avatar'; id: AvatarId } | { kind: 'foto'; url: string }
export type Look = { title: BuyerTitle; frame: FrameId; picture: Picture }

function unlocked<T extends { from: number }>(items: T[], spent: number): T[] {
	return items.filter((item) => spent >= item.from)
}

export function topTitle(spent: number): BuyerTitleId {
	return unlocked(BUYER_TITLES, spent).at(-1)?.id ?? 'cliente'
}

export function topFrame(spent: number): FrameId {
	return unlocked(FRAMES, spent).at(-1)?.id ?? 'ninguno'
}

/** Respeta lo elegido hasta que se desbloquea algo nuevo; entonces muestra lo nuevo. */
function resolve<T extends { id: string; from: number }>(items: T[], spent: number, choice: string | null, topAtChoice: string | null): T {
	const available = unlocked(items, spent)
	const top = available.at(-1) ?? items[0]
	if (topAtChoice !== top.id) return top
	return available.find((item) => item.id === choice) ?? top
}

export function resolveLook(spent: number, row: LookRow | null, photoUrl: string | null): Look {
	const avatar = AVATARS.find((item) => item.id === row?.picture)
	let picture: Picture = { kind: 'inicial' }
	if (row?.picture === 'foto' && photoUrl && spent >= PHOTO_AMOUNT) picture = { kind: 'foto', url: photoUrl }
	else if (avatar && spent >= AVATAR_AMOUNT) picture = { kind: 'avatar', id: avatar.id }
	return {
		title: resolve(BUYER_TITLES, spent, row?.title ?? null, row?.title_top ?? null),
		frame: resolve(FRAMES, spent, row?.frame ?? null, row?.frame_top ?? null).id,
		picture,
	}
}
