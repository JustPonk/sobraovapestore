import * as THREE from 'three'

/**
 * Polo oversize modelado por fórmula, a partir de la foto del polo real.
 * Unidades: el largo del cuello al dobladillo es 1.45. El origen es la base del cuello.
 */
export const SHIRT_LENGTH = 1.45
/** Zona que cubre la textura plana (delantera y espalda usan el mismo encuadre). */
export const SHIRT_FRAME = { x: 0.74, top: 0.04, bottom: -1.52 }

type Point = [number, number]

const HEM: Point = [0.45, -SHIRT_LENGTH]
const ARMPIT: Point = [0.42, -0.53]
const SHOULDER: Point = [0.4, -0.12]
const CUFF_OUT: Point = [0.67, -0.63]
const CUFF_IN: Point = [0.475, -0.75]
const NECK = 0.165
const NECK_RATIO = NECK / SHOULDER[0]

const mix = (a: number, b: number, t: number) => a + (b - a) * t

function distance([px, py]: Point, [ax, ay]: Point, [bx, by]: Point) {
	const dx = bx - ax
	const dy = by - ay
	const t = Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
	return Math.hypot(px - ax - dx * t, py - ay - dy * t)
}

/** Distancia a las costuras cerradas. Cuello, puños y dobladillo quedan abiertos. */
function seamDistance(x: number, y: number) {
	const p: Point = [Math.abs(x), y]
	return Math.min(
		distance(p, HEM, ARMPIT),
		distance(p, ARMPIT, CUFF_IN),
		distance(p, SHOULDER, CUFF_OUT),
		distance(p, [NECK, 0], SHOULDER)
	)
}

function armhole(t: number): Point {
	return [mix(ARMPIT[0], SHOULDER[0], t) - 0.03 * Math.sin(Math.PI * t), mix(ARMPIT[1], SHOULDER[1], t)]
}

function neckline(u: number, front: boolean) {
	const k = Math.abs(u) / NECK_RATIO
	if (k >= 1) return mix(0, SHOULDER[1], (Math.abs(u) - NECK_RATIO) / (1 - NECK_RATIO))
	return -(front ? 0.125 : 0.035) * Math.sqrt(1 - k * k)
}

/** Volumen y pliegues de la tela en un punto de la silueta. */
function drape(x: number, y: number, front: boolean, seed: number): THREE.Vector3 {
	const h = Math.min(1, Math.max(0, -y / SHIRT_LENGTH))
	const puff = Math.sqrt(1 - (1 - Math.min(1, seamDistance(x, y) / 0.17)) ** 2)
	const side = front ? 1 : -1
	const sleeve = THREE.MathUtils.smoothstep(Math.abs(x), 0.4, 0.5)
	const s = seed + (front ? 0 : 4.7)
	let folds = 0.044 * h * Math.sin(x * 12.5 + s + 0.7 * Math.sin(y * 2.1 + s * 1.7))
	folds += 0.017 * h * Math.sin(x * 26 + s * 2.3 + y * 1.4)
	// Tensión en diagonal desde el hombro hacia el costado.
	folds += 0.017 * Math.exp(-(((Math.abs(x) - 0.3 - (y + 0.12) * 0.16) / 0.05) ** 2)) * (1 - h)
	folds += 0.012 * Math.sin((Math.abs(x) * 0.5 - y) * 27 + s) * (0.25 + sleeve) * (1 - h * 0.6)
	const depth = (front ? 0.1 : 0.075) + 0.035 * h
	const shared = 0.028 * h * h * Math.sin(x * 5.5 + seed * 3.1)
	return new THREE.Vector3(x, y + 0.012 * h * h * Math.sin(x * 8 + seed), side * depth * puff + folds * puff + shared)
}

interface Grid {
	points: Point[][]
	flip: boolean
}

function silhouette(front: boolean): Grid[] {
	const armRows = 16
	const bodyRows = 30
	const us: number[] = []
	for (let i = 0; i <= 10; i++) us.push(mix(-1, -NECK_RATIO, i / 10))
	for (let i = 1; i <= 16; i++) us.push(mix(-NECK_RATIO, NECK_RATIO, i / 16))
	for (let i = 1; i <= 10; i++) us.push(mix(NECK_RATIO, 1, i / 10))

	const edge: Point[] = []
	for (let i = 0; i < bodyRows; i++) edge.push([mix(HEM[0], ARMPIT[0], i / bodyRows), mix(HEM[1], ARMPIT[1], i / bodyRows)])
	for (let i = 0; i <= armRows; i++) edge.push(armhole(i / armRows))

	const body = edge.map(([ex, ey]) => {
		const s = (ey - HEM[1]) / (SHOULDER[1] - HEM[1])
		return us.map<Point>((u) => [u * ex, mix(HEM[1], neckline(u, front), s)])
	})
	const sleeve = (sign: 1 | -1): Grid => ({
		flip: sign < 0,
		points: Array.from({ length: armRows + 1 }, (_, i) => {
			const t = i / armRows
			const [ax, ay] = armhole(t)
			return Array.from({ length: 15 }, (_, j) => {
				const s = j / 14
				return [sign * mix(ax, mix(CUFF_IN[0], CUFF_OUT[0], t), s), mix(ay, mix(CUFF_IN[1], CUFF_OUT[1], t), s)] as Point
			})
		}),
	})
	return [{ points: body, flip: false }, sleeve(1), sleeve(-1)]
}

export interface ShirtGeometry {
	front: THREE.BufferGeometry
	back: THREE.BufferGeometry
	collar: THREE.BufferGeometry
}

export function createShirtGeometry(seed: number): ShirtGeometry {
	const halves = [true, false].map((front) => {
		const position: number[] = []
		const uv: number[] = []
		const index: number[] = []
		for (const grid of silhouette(front)) {
			const start = position.length / 3
			const columns = grid.points[0].length
			for (const row of grid.points) {
				for (const [x, y] of row) {
					const p = drape(x, y, front, seed)
					position.push(p.x, p.y, p.z)
					// La espalda se lee desde atrás: su textura va en espejo.
					uv.push(0.5 + ((front ? 1 : -1) * x) / (2 * SHIRT_FRAME.x), (y - SHIRT_FRAME.bottom) / (SHIRT_FRAME.top - SHIRT_FRAME.bottom))
				}
			}
			for (let r = 0; r < grid.points.length - 1; r++) {
				for (let c = 0; c < columns - 1; c++) {
					const a = start + r * columns + c
					const [b, d, e] = [a + 1, a + columns, a + columns + 1]
					if (front !== grid.flip) index.push(a, b, e, a, e, d)
					else index.push(a, e, b, a, d, e)
				}
			}
		}
		const geometry = new THREE.BufferGeometry()
		geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
		geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
		geometry.setIndex(index)
		geometry.computeVertexNormals()
		return geometry
	})

	// Delantera, espalda y mangas comparten bordes: se promedian las normales para que no se marque el corte.
	const sums = new Map<string, THREE.Vector3>()
	const keyAt = (p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) =>
		`${Math.round(p.getX(i) * 2e3)}|${Math.round(p.getY(i) * 2e3)}|${Math.round(p.getZ(i) * 2e3)}`
	const normal = new THREE.Vector3()
	for (const { attributes } of halves) {
		for (let i = 0; i < attributes.position.count; i++) {
			const key = keyAt(attributes.position, i)
			normal.fromBufferAttribute(attributes.normal, i)
			const sum = sums.get(key)
			if (sum) sum.add(normal)
			else sums.set(key, normal.clone())
		}
	}
	for (const { attributes } of halves) {
		for (let i = 0; i < attributes.position.count; i++) {
			normal.copy(sums.get(keyAt(attributes.position, i))!).normalize()
			attributes.normal.setXYZ(i, normal.x, normal.y, normal.z)
		}
	}

	const ring: THREE.Vector3[] = []
	for (let i = 0; i <= 20; i++) {
		const u = mix(-NECK_RATIO, NECK_RATIO, i / 20)
		ring.push(drape(u * SHOULDER[0], neckline(u, true), true, seed))
	}
	for (let i = 19; i > 0; i--) {
		const u = mix(-NECK_RATIO, NECK_RATIO, i / 20)
		ring.push(drape(u * SHOULDER[0], neckline(u, false), false, seed))
	}
	const collar = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 90, 0.0135, 8, true)
	return { front: halves[0], back: halves[1], collar }
}

/** Colgador de alambre. El origen es el centro del tubo del perchero. */
export function createHangerGeometry(neckY: number): THREE.BufferGeometry {
	const points = [
		new THREE.Vector3(-0.052, -0.022, 0),
		new THREE.Vector3(-0.05, 0.022, 0),
		new THREE.Vector3(0, 0.054, 0),
		new THREE.Vector3(0.05, 0.02, 0),
		new THREE.Vector3(0.042, -0.035, 0),
		new THREE.Vector3(0.004, -0.085, 0),
		new THREE.Vector3(0, -0.13, 0),
		new THREE.Vector3(0, neckY + 0.085, 0),
	]
	const hook = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 60, 0.0085, 8)
	const y = neckY + 0.08
	const arms = new THREE.CatmullRomCurve3(
		[
			new THREE.Vector3(-0.37, neckY - 0.135, 0),
			new THREE.Vector3(-0.2, neckY - 0.03, 0),
			new THREE.Vector3(-0.05, y - 0.012, 0),
			new THREE.Vector3(0, y, 0),
			new THREE.Vector3(0.05, y - 0.012, 0),
			new THREE.Vector3(0.2, neckY - 0.03, 0),
			new THREE.Vector3(0.37, neckY - 0.135, 0),
		],
		false,
		'catmullrom',
		0.4
	)
	const shoulders = new THREE.TubeGeometry(arms, 60, 0.0105, 8)
	const merged = new THREE.BufferGeometry()
	const position: number[] = []
	const normals: number[] = []
	const index: number[] = []
	for (const part of [hook, shoulders]) {
		const start = position.length / 3
		position.push(...(part.attributes.position.array as Float32Array))
		normals.push(...(part.attributes.normal.array as Float32Array))
		index.push(...Array.from(part.index!.array, (value) => value + start))
		part.dispose()
	}
	merged.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
	merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
	merged.setIndex(index)
	return merged
}
