import type { Side } from './sobradinScene'

export interface Box {
	left: number
	top: number
	right: number
	bottom: number
}

export interface Place {
	left: number
	bottom: number
	side: Side
}

const GAP = 12
const EDGE = 6

const overlaps = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top

/** Un lugar junto a lo señalado que no lo tape ni choque con el chat; null si no hay. */
export function besideTarget(target: Box, size: { width: number; height: number }, view: { width: number; height: number }, chat: Box | null, isHeading: boolean): Place | null {
	const { width, height } = size
	const center = Math.min(view.width - width - EDGE, Math.max(EDGE, (target.left + target.right - width) / 2))
	const level = Math.min(target.bottom, view.height - EDGE)
	const below: Place = { left: center, bottom: target.bottom + GAP + height, side: 'arriba' }
	const options: Place[] = [
		// Un título ocupa todo el ancho, pero su texto no: se para al final.
		...(isHeading ? [{ left: Math.min(target.right, view.width - EDGE) - width, bottom: target.bottom, side: 'izquierda' as const }] : []),
		// Junto a un botón del menú taparía a los vecinos: mejor debajo.
		...(target.bottom - target.top < 90 && !isHeading ? [below] : []),
		{ left: target.right + GAP, bottom: level, side: 'izquierda' },
		below,
		{ left: target.left - GAP - width, bottom: level, side: 'derecha' },
		{ left: center, bottom: target.top - GAP, side: 'abajo' },
	]
	return (
		options.find(({ left, bottom }) => {
			const box = { left, right: left + width, top: bottom - height, bottom }
			return box.left >= EDGE && box.right <= view.width - EDGE && box.top >= EDGE && box.bottom <= view.height && !(chat && overlaps(box, chat))
		}) ?? null
	)
}
