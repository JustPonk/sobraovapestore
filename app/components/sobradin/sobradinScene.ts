import * as THREE from 'three'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import { drawFace, FACE, type Expression } from './sobradinFace'

const SKIN = '#d9d5ff'
const INK = '#2b1f97'
const PINK = '#ff4f79'
/** Profundidad del cuerpo respecto al ancho. */
const DEPTH = 0.82
const NECK = 1.76

export type Trick = 'salto' | 'saludo' | 'estrella' | 'curioso'
export type Side = 'izquierda' | 'derecha' | 'arriba' | 'abajo'

export interface SobradinScene {
	play: (trick: Trick) => void
	setTalking: (talking: boolean) => void
	/** Señala con el brazo hacia un lado; null para dejar de señalar. */
	point: (side: Side | null) => void
	/** Hacia dónde mira, de -1 a 1. */
	look: (x: number, y: number) => void
	setPaused: (paused: boolean) => void
	resize: () => void
	dispose: () => void
}

const HEAD_PROFILE = [[0, 1.76], [0.45, 1.78], [0.74, 1.87], [0.94, 2.03], [1, 2.2], [0.965, 2.37], [0.86, 2.61], [0.745, 2.85], [0.675, 3.02], [0.6, 3.11], [0.46, 3.185], [0.24, 3.25], [0, 3.265]]
const BODY_PROFILE = [[0, 0.4], [0.55, 0.44], [0.8, 0.64], [0.82, 0.9], [0.7, 1.22], [0.55, 1.48], [0.47, 1.64], [0, 1.66]]
const COLLAR_PROFILE = [[0, 1.56], [0.5, 1.56], [0.59, 1.6], [0.61, 1.68], [0.59, 1.76], [0.5, 1.8], [0, 1.8]]
const ARM_PROFILE = [[0, -1.02], [0.17, -0.97], [0.275, -0.8], [0.285, -0.6], [0.215, -0.28], [0.14, 0], [0, 0.06]]

function smooth(profile: number[][], count: number) {
	const curve = new THREE.CatmullRomCurve3(profile.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal')
	return curve.getPoints(count).map(({ x, y }) => new THREE.Vector2(Math.max(0, x), y))
}

function lathe(profile: number[][], depth = 1) {
	const geometry = new THREE.LatheGeometry(smooth(profile, 40), 48)
	geometry.scale(1, 1, depth)
	return geometry
}

/** Radio de la cabeza a una altura, para pegarle la cara encima. */
function headRadius(points: THREE.Vector2[], y: number) {
	for (let i = 1; i < points.length; i++) {
		const a = points[i - 1]
		const b = points[i]
		if (y >= a.y && y <= b.y && b.y > a.y) return a.x + ((y - a.y) / (b.y - a.y)) * (b.x - a.x)
	}
	return 0
}

function faceGeometry() {
	const points = smooth(HEAD_PROFILE, 160)
	const columns = 40
	const rows = 28
	const bottom = NECK + 0.045
	const top = bottom + (FACE.bottom - FACE.top) / 300
	const position: number[] = []
	const uv: number[] = []
	const index: number[] = []
	for (let r = 0; r <= rows; r++) {
		const y = bottom + ((top - bottom) * r) / rows
		const radius = headRadius(points, y)
		for (let c = 0; c <= columns; c++) {
			const x = ((c / columns) * 2 - 1) * radius * 0.97
			position.push(x * 1.006, y, Math.sqrt(Math.max(0, radius * radius - x * x)) * DEPTH + 0.012)
			uv.push((x + 1) / 2, r / rows)
			if (r < rows && c < columns) {
				const i = r * (columns + 1) + c
				index.push(i, i + 1, i + columns + 1, i + 1, i + columns + 2, i + columns + 1)
			}
		}
	}
	const geometry = new THREE.BufferGeometry()
	geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
	geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
	geometry.setIndex(index)
	geometry.computeVertexNormals()
	return geometry
}

/** Piernas abiertas con las puntas hacia arriba, como está sentado en el dibujo. */
function legsGeometry() {
	const shape = new THREE.Shape()
	shape.moveTo(0, 0.6)
	shape.lineTo(0.62, 0.58)
	shape.quadraticCurveTo(0.92, 0.36, 1.13, 0.57)
	shape.quadraticCurveTo(1.22, 0.3, 1.08, 0.05)
	shape.quadraticCurveTo(0.5, 0.17, 0, 0.17)
	shape.quadraticCurveTo(-0.5, 0.17, -1.08, 0.05)
	shape.quadraticCurveTo(-1.22, 0.3, -1.13, 0.57)
	shape.quadraticCurveTo(-0.92, 0.36, -0.62, 0.58)
	shape.closePath()
	const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.06, bevelSegments: 6, curveSegments: 16 })
	geometry.translate(0, 0, 0.02)
	geometry.deleteAttribute('uv')
	geometry.deleteAttribute('normal')
	const merged = mergeVertices(geometry, 0.002)
	merged.computeVertexNormals()
	geometry.dispose()
	return merged
}

function starGeometry() {
	const shape = new THREE.Shape()
	for (let i = 0; i < 10; i++) {
		const radius = i % 2 ? 0.11 : 0.24
		const angle = Math.PI / 2 + (i * Math.PI) / 5
		shape[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * radius, Math.sin(angle) * radius)
	}
	shape.closePath()
	const geometry = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 })
	geometry.center()
	return geometry
}

const TRICK_SECONDS: Record<Trick, number> = { salto: 0.95, saludo: 1.9, estrella: 2.8, curioso: 2 }
const POINTING: Record<Side, [number, number, number]> = {
	izquierda: [-1, 0.25, 0.3],
	derecha: [1, 0.25, 0.3],
	arriba: [0.35, 1, 0.3],
	abajo: [0.75, -0.75, 0.45],
}
const DOWN = new THREE.Vector3(0, -1, 0)

export function createSobradin(canvas: HTMLCanvasElement, onReady: () => void): SobradinScene {
	const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' })
	renderer.setClearColor(0x000000, 0)

	const scene = new THREE.Scene()
	scene.add(new THREE.HemisphereLight('#ffffff', '#8f86e6', 2.1))
	const sun = new THREE.DirectionalLight('#ffffff', 1.9)
	sun.position.set(-2.5, 5, 5)
	scene.add(sun)
	const camera = new THREE.PerspectiveCamera(20, 1, 1, 40)
	camera.position.set(0, 3, 12.6)
	camera.lookAt(0, 1.98, 0)

	const disposables: Array<{ dispose: () => void }> = []
	const keep = <T extends { dispose: () => void }>(item: T) => {
		disposables.push(item)
		return item
	}
	const skin = keep(new THREE.MeshStandardMaterial({ color: SKIN, roughness: 0.55 }))
	const navy = keep(new THREE.MeshStandardMaterial({ color: INK, roughness: 0.5 }))
	const pink = keep(new THREE.MeshStandardMaterial({ color: PINK, roughness: 0.4 }))
	// Contorno azul del dibujo: la misma pieza un poco más gruesa, vista por dentro.
	const outline = keep(new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }))
	outline.onBeforeCompile = (shader) => {
		shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.036;')
	}

	const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, outlined = true) => {
		keep(geometry)
		const mesh = new THREE.Mesh(geometry, material)
		if (outlined) mesh.add(new THREE.Mesh(geometry, outline))
		parent.add(mesh)
		return mesh
	}

	const pet = new THREE.Group()
	scene.add(pet)
	add(pet, legsGeometry(), skin)
	const torso = new THREE.Group()
	pet.add(torso)
	add(torso, lathe(BODY_PROFILE, DEPTH), skin)
	add(torso, lathe(COLLAR_PROFILE, 0.9), navy, false)

	const armGeometry = lathe(ARM_PROFILE)
	const arms = ([-1, 1] as const).map((side) => {
		const arm = new THREE.Group()
		arm.position.set(side * 0.6, 1.38, 0.3)
		torso.add(arm)
		add(arm, armGeometry, skin)
		const rest = new THREE.Vector3(side * -0.3, -0.72, 0.5).normalize()
		return { side, arm, rest, aim: rest.clone(), current: rest.clone() }
	})

	const head = new THREE.Group()
	head.position.y = NECK
	torso.add(head)
	const skull = new THREE.Group()
	skull.position.y = -NECK
	head.add(skull)
	add(skull, lathe(HEAD_PROFILE, DEPTH), skin)

	const antennas = ([-1, 1] as const).map((side) => {
		const antenna = new THREE.Group()
		antenna.position.set(side * 0.62, 3.04, 0)
		skull.add(antenna)
		const curve = new THREE.CatmullRomCurve3([[0, -0.06], [0.09, 0.13], [0.02, 0.32], [0.0, 0.42], [0.07, 0.52], [0.13, 0.55]].map(([x, y]) => new THREE.Vector3(side * x, y, 0)))
		add(antenna, new THREE.TubeGeometry(curve, 28, 0.05, 12), skin)
		const tip = add(antenna, new THREE.SphereGeometry(0.068, 16, 12), skin)
		tip.position.set(side * 0.13, 0.55, 0)
		return { side, antenna }
	})

	const faceCanvas = document.createElement('canvas')
	faceCanvas.width = 768
	faceCanvas.height = Math.round((768 * (FACE.bottom - FACE.top)) / (FACE.right - FACE.left))
	const faceContext = faceCanvas.getContext('2d')!
	const faceTexture = keep(new THREE.CanvasTexture(faceCanvas))
	faceTexture.colorSpace = THREE.SRGBColorSpace
	faceTexture.anisotropy = 4
	const face = new THREE.Mesh(keep(faceGeometry()), keep(new THREE.MeshBasicMaterial({ map: faceTexture, transparent: true, depthWrite: false, toneMapped: false })))
	skull.add(face)

	const star = add(pet, starGeometry(), pink, false)
	star.visible = false

	const expression: Expression = { open: 1, lookX: 0, lookY: 0, talk: 0 }
	let drawn = ''
	const paintFace = () => {
		// Solo se vuelve a dibujar cuando algo cambió de verdad.
		const key = [expression.open, expression.lookX, expression.lookY, expression.talk].map((value) => Math.round(value * 12)).join()
		if (key === drawn) return
		drawn = key
		drawFace(faceContext, expression)
		faceTexture.needsUpdate = true
	}

	const gaze = new THREE.Vector2()
	const aim = new THREE.Vector2()
	let talking = false
	let pointing: Side | null = null
	let trick: { name: Trick; start: number } | null = null
	let nextBlink = 2
	let blinkStart = -1
	let time = 0
	let last = 0
	let frame = 0
	let paused = false
	let disposed = false

	const pose = (delta: number) => {
		time += delta
		const ease = 1 - Math.exp(-delta * 9)
		const step = trick ? (time - trick.start) / TRICK_SECONDS[trick.name] : 1
		if (step >= 1) trick = null
		const playing = trick?.name

		if (time > nextBlink) {
			blinkStart = time
			nextBlink = time + 2.6 + Math.random() * 3.4
		}
		const blink = (time - blinkStart) / 0.2
		expression.open = blink < 1 ? Math.abs(blink * 2 - 1) : 1
		expression.talk = talking ? 0.5 + 0.5 * Math.sin(time * 15) : 0

		aim.set(gaze.x, gaze.y)
		if (pointing) aim.set(POINTING[pointing][0] * 0.9, -POINTING[pointing][1] * 0.8)
		if (playing === 'curioso') aim.set(Math.sin(step * Math.PI * 2) * 0.9, -0.2)
		expression.lookX += (aim.x - expression.lookX) * ease
		expression.lookY += (aim.y - expression.lookY) * ease

		// Salto: se encoge, sube y cae con rebote.
		let lift = 0
		let squash = Math.sin(time * 2.1) * 0.008
		if (playing === 'salto') {
			if (step < 0.2) squash = -0.12 * Math.sin((step / 0.2) * Math.PI * 0.5)
			else if (step < 0.72) {
				const air = (step - 0.2) / 0.52
				lift = 0.26 * 4 * air * (1 - air)
				squash = 0.07 * Math.sin(air * Math.PI)
			} else squash = -0.1 * Math.sin(((step - 0.72) / 0.28) * Math.PI)
		}
		pet.position.y = lift
		pet.scale.set(1 - squash * 0.6, 1 + squash, 1 - squash * 0.6)

		head.rotation.y = expression.lookX * 0.34
		head.rotation.x = expression.lookY * 0.16 + (talking ? Math.sin(time * 7) * 0.025 : 0)
		head.rotation.z = (playing === 'curioso' ? Math.sin(step * Math.PI) * 0.16 : 0) + (playing === 'saludo' ? Math.sin(step * Math.PI) * -0.1 : 0) + Math.sin(time * 1.3) * 0.015
		torso.rotation.z = playing === 'saludo' ? Math.sin(step * Math.PI) * 0.05 : 0
		for (const { side, antenna } of antennas) {
			const lively = playing || talking ? 0.16 : 0.05
			antenna.rotation.z = Math.sin(time * (playing ? 11 : 2.4) + side) * lively - lift * side * 0.35
		}

		for (const item of arms) {
			const { side, arm, rest, aim: target, current } = item
			target.copy(rest)
			if (playing === 'saludo' && side === 1) target.set(1 + Math.sin(time * 13) * 0.25, 0.75, 0.3)
			else if (playing === 'salto' && lift > 0) target.set(side * 0.9, 0.2, 0.3)
			else if (playing === 'estrella') target.set(side * 0.45, -0.35, 0.85)
			else if (pointing) {
				const [x, y, z] = POINTING[pointing]
				if (side === (x < 0 ? -1 : 1)) target.set(x, y + Math.sin(time * 6) * 0.08, z)
			} else if (talking) target.set(side * 0.3, -0.75 + Math.sin(time * 5 + side) * 0.14, 0.6)
			current.lerp(target.normalize(), ease).normalize()
			arm.quaternion.setFromUnitVectors(DOWN, current)
		}

		star.visible = playing === 'estrella'
		if (star.visible) {
			// Tres pases de una mano a la otra.
			const pass = Math.min(2.999, step * 3)
			const flight = pass % 1
			const way = Math.floor(pass) % 2 ? -1 : 1
			const size = Math.min(1, step * 10, (1 - step) * 10)
			star.position.set(way * (flight * 2 - 1) * 0.82, 1.3 + 4 * flight * (1 - flight) * 0.75, 1.25)
			star.rotation.set(0, time * 3, time * 5)
			star.scale.setScalar(Math.max(0.001, size))
			expression.lookX = THREE.MathUtils.clamp(star.position.x, -1, 1)
			expression.lookY = -(star.position.y - 1.6) * 0.7
		}
		paintFace()
	}

	const render = (now: number) => {
		frame = 0
		if (paused || disposed) return
		frame = requestAnimationFrame(render)
		// 30 cuadros por segundo bastan en reposo: así casi no gasta batería.
		const lively = trick || talking || pointing
		if (now - last < (lively ? 14 : 30)) return
		const delta = Math.min(0.05, (now - last) / 1000)
		last = now
		pose(delta)
		renderer.render(scene, camera)
	}
	const start = () => {
		if (!frame && !paused && !disposed) {
			last = performance.now()
			frame = requestAnimationFrame(render)
		}
	}

	const resize = () => {
		const { clientWidth: width, clientHeight: height } = canvas
		if (!width || !height) return
		renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
		renderer.setSize(width, height, false)
		camera.aspect = width / height
		camera.updateProjectionMatrix()
	}
	resize()
	pose(0.01)
	renderer.render(scene, camera)
	onReady()
	start()

	return {
		play: (name) => {
			if (!trick) trick = { name, start: time }
		},
		setTalking: (value) => {
			talking = value
		},
		point: (side) => {
			pointing = side
		},
		look: (x, y) => gaze.set(x, y),
		setPaused: (value) => {
			paused = value
			start()
		},
		resize,
		dispose: () => {
			disposed = true
			cancelAnimationFrame(frame)
			for (const item of disposables) item.dispose()
			renderer.dispose()
		},
	}
}
