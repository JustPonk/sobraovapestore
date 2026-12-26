import * as THREE from 'three'

import type { SystemPart } from './story'

/**
 * Equipo del hero reconstruido por piezas a partir de public/itemhero.png.
 * La pantalla mira a +Z y la «S» a +X. El cuerpo mide 3 de alto y está centrado en el origen.
 */
export const BODY = { x: 1.04, y: 3, z: 1.7 }
export const SCREEN_Y = 0.36
export const EMBLEM_Y = -0.12

/** Contorno de la «S» con estrella, trazado del logo (alto = 1). */
export const S_OUTLINE: Array<[number, number]> = [
	[-0.125, 0.5], [-0.114, 0.496], [-0.102, 0.473], [-0.057, 0.356], [0.527, 0.356], [0.534, 0.348], [0.53, 0.322], [0.432, 0.087],
	[0.167, 0.095], [0.117, 0.095], [0.11, 0.087], [0.117, 0.068], [0.39, -0.011], [0.386, -0.038], [0.201, -0.492], [0.193, -0.5],
	[-0.527, -0.5], [-0.534, -0.492], [-0.405, -0.167], [-0.159, -0.174], [-0.114, -0.174], [-0.106, -0.167], [-0.114, -0.148],
	[-0.367, -0.068], [-0.235, 0.254], [-0.489, 0.326], [-0.5, 0.333], [-0.5, 0.348], [-0.489, 0.356], [-0.193, 0.356], [-0.148, 0.47],
]

function roundedRect(width: number, height: number, radius: number): THREE.Shape {
	const x = width / 2
	const y = height / 2
	const shape = new THREE.Shape()
	shape.moveTo(-x + radius, -y)
	shape.lineTo(x - radius, -y)
	shape.absarc(x - radius, -y + radius, radius, -Math.PI / 2, 0, false)
	shape.lineTo(x, y - radius)
	shape.absarc(x - radius, y - radius, radius, 0, Math.PI / 2, false)
	shape.lineTo(-x + radius, y)
	shape.absarc(-x + radius, y - radius, radius, Math.PI / 2, Math.PI, false)
	shape.lineTo(-x, -y + radius)
	shape.absarc(-x + radius, -y + radius, radius, Math.PI, Math.PI * 1.5, false)
	return shape
}

/** Placa vertical centrada en el origen, con canto biselado. */
function plate(shape: THREE.Shape, depth: number, bevel: number) {
	const geometry = new THREE.ExtrudeGeometry(shape, {
		depth: depth - bevel * 2,
		bevelEnabled: true,
		bevelSize: bevel,
		bevelThickness: bevel,
		bevelOffset: -bevel,
		bevelSegments: 3,
		curveSegments: 14,
	})
	geometry.translate(0, 0, -depth / 2 + bevel)
	return geometry
}

/** Media carcasa: una «C» que envuelve el lado +X, extruida a lo alto. */
function shellGeometry() {
	const outerX = BODY.x / 2
	const outerZ = BODY.z / 2
	const radius = 0.2
	const wall = 0.075
	const inner = radius - wall
	const shape = new THREE.Shape()
	// En planta: x = ancho del equipo, y = -profundidad.
	shape.moveTo(0.012, -outerZ)
	shape.lineTo(outerX - radius, -outerZ)
	shape.absarc(outerX - radius, -outerZ + radius, radius, -Math.PI / 2, 0, false)
	shape.lineTo(outerX, outerZ - radius)
	shape.absarc(outerX - radius, outerZ - radius, radius, 0, Math.PI / 2, false)
	shape.lineTo(0.012, outerZ)
	shape.lineTo(0.012, outerZ - wall)
	shape.lineTo(outerX - radius, outerZ - wall)
	shape.absarc(outerX - radius, outerZ - radius, inner, Math.PI / 2, 0, true)
	shape.lineTo(outerX - wall, -outerZ + radius)
	shape.absarc(outerX - radius, -outerZ + radius, inner, 0, -Math.PI / 2, true)
	shape.lineTo(0.012, -outerZ + wall)
	const geometry = plate(shape, BODY.y - 0.18, 0.012)
	geometry.rotateX(-Math.PI / 2)
	return geometry
}

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void) {
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	draw(canvas.getContext('2d')!)
	const texture = new THREE.CanvasTexture(canvas)
	texture.colorSpace = THREE.SRGBColorSpace
	texture.anisotropy = 8
	return texture
}

/** Metal cepillado en círculo, como el botón de encendido del equipo real. */
function brushedTexture() {
	return canvasTexture(256, 256, (ctx) => {
		const gradient = ctx.createConicGradient(0.5, 128, 128)
		const stops = ['#77748f', '#f3f1ff', '#8c89a6', '#c9c5e2', '#716e88', '#ffffff', '#8582a0', '#d4d0ea', '#77748f']
		stops.forEach((color, i) => gradient.addColorStop(i / (stops.length - 1), color))
		ctx.fillStyle = gradient
		ctx.fillRect(0, 0, 256, 256)
		ctx.strokeStyle = 'rgba(30,24,70,0.10)'
		for (let r = 4; r < 128; r += 3) {
			ctx.beginPath()
			ctx.arc(128, 128, r, 0, Math.PI * 2)
			ctx.stroke()
		}
	})
}

function boardTexture() {
	return canvasTexture(384, 1024, (ctx) => {
		ctx.fillStyle = '#17114d'
		ctx.fillRect(0, 0, 384, 1024)
		ctx.lineWidth = 5
		ctx.lineJoin = 'round'
		for (let i = 0; i < 26; i++) {
			const x = 24 + ((i * 67) % 336)
			const y = 40 + ((i * 151) % 900)
			const turn = i % 2 ? 48 : -48
			ctx.strokeStyle = i % 5 === 0 ? '#ff4f79' : '#8f84ee'
			ctx.beginPath()
			ctx.moveTo(x, y)
			ctx.lineTo(x, y + 60)
			ctx.lineTo(x + turn, y + 108)
			ctx.lineTo(x + turn, y + 190)
			ctx.stroke()
			ctx.fillStyle = '#dedcff'
			ctx.beginPath()
			ctx.arc(x, y, 9, 0, Math.PI * 2)
			ctx.arc(x + turn, y + 190, 9, 0, Math.PI * 2)
			ctx.fill()
		}
	})
}

export interface DevicePose {
	/** Cuánto se abre la carcasa en dos mitades. */
	split: number
	/** Cuánto se separan todas las piezas. */
	explode: number
	/** Brillo de la «S» (0 a 1). */
	emblem: number
	/** Brillo de la pantalla (0 a 1). */
	screen: number
}

export interface Device {
	root: THREE.Group
	/** Puntos que siguen las etiquetas de la escena «Hecho en casa». */
	anchors: Record<SystemPart, THREE.Object3D>
	/** Extremos de la pantalla y de la «S», para que los cambios de escena nazcan de ahí. */
	corners: { screen: [THREE.Object3D, THREE.Object3D]; emblem: [THREE.Object3D, THREE.Object3D] }
	pose: (pose: DevicePose) => void
	/** Escribe el número y el nombre de la escena en la pantalla. */
	showScene: (number: number, total: number, name: string) => void
	dispose: () => void
}

export function createDevice(displayFont: string, textFont: string): Device {
	const disposables: Array<{ dispose: () => void }> = []
	const keep = <T extends { dispose: () => void }>(thing: T) => {
		disposables.push(thing)
		return thing
	}

	const shellMetal = keep(new THREE.MeshStandardMaterial({ color: '#6d709a', metalness: 0.92, roughness: 0.34 }))
	const panelMetal = keep(new THREE.MeshStandardMaterial({ color: '#62658c', metalness: 0.85, roughness: 0.46 }))
	const darkMetal = keep(new THREE.MeshStandardMaterial({ color: '#1b1c33', metalness: 0.95, roughness: 0.27 }))
	const blackGloss = keep(new THREE.MeshStandardMaterial({ color: '#07070f', metalness: 0.3, roughness: 0.22 }))
	const brushed = keep(new THREE.MeshStandardMaterial({ map: keep(brushedTexture()), metalness: 0.75, roughness: 0.32 }))
	const steel = keep(new THREE.MeshStandardMaterial({ color: '#c9c6de', metalness: 1, roughness: 0.25 }))
	const glass = keep(new THREE.MeshStandardMaterial({ color: '#b9a6ff', metalness: 0, roughness: 0.04, transparent: true, opacity: 0.26, side: THREE.DoubleSide, depthWrite: false }))
	const wrap = keep(new THREE.MeshStandardMaterial({ color: '#ff4f79', metalness: 0.1, roughness: 0.42 }))
	const emblemMaterial = keep(new THREE.MeshStandardMaterial({ color: '#2a1cd0', emissive: '#3a22ff', emissiveIntensity: 1, metalness: 0.3, roughness: 0.35 }))
	const emblemEdge = keep(new THREE.MeshStandardMaterial({ color: '#120b45', emissive: '#a24bff', emissiveIntensity: 0.6, metalness: 0.4, roughness: 0.4 }))

	const root = new THREE.Group()
	const group = () => {
		const g = new THREE.Group()
		root.add(g)
		return g
	}
	const add = (parent: THREE.Object3D, geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
		const mesh = new THREE.Mesh(keep(geometry), material)
		mesh.position.set(x, y, z)
		parent.add(mesh)
		return mesh
	}
	const cylinder = (top: number, bottom: number, height: number, segments = 56, open = false) => new THREE.CylinderGeometry(top, bottom, height, segments, 1, open)
	const lathe = (points: Array<[number, number]>) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 64)

	// --- Carcasa: dos mitades iguales; la izquierda es la derecha girada.
	const shell = shellGeometry()
	const panel = plate(roundedRect(1.3, 2.62, 0.08), 0.03, 0.01)
	const halves = [1, -1].map((side) => {
		const half = group()
		const turned = new THREE.Group()
		turned.rotation.y = side > 0 ? 0 : Math.PI
		half.add(turned)
		add(turned, shell, shellMetal)
		add(turned, panel, panelMetal, BODY.x / 2 + 0.006).rotation.y = Math.PI / 2
		const outline = new THREE.Shape(S_OUTLINE.map(([x, y]) => new THREE.Vector2(x, y)))
		const edge = add(turned, plate(outline, 0.02, 0.004), emblemEdge, BODY.x / 2 + 0.022, EMBLEM_Y, 0)
		edge.rotation.y = Math.PI / 2
		edge.scale.set(1.045, 1.045, 1)
		add(turned, plate(outline, 0.026, 0.006), emblemMaterial, BODY.x / 2 + 0.027, EMBLEM_Y, 0).rotation.y = Math.PI / 2
		return half
	})

	// --- Tapa y base
	const cap = () => {
		const shape = roundedRect(BODY.x, BODY.z, 0.2)
		const geometry = plate(shape, 0.1, 0.03)
		geometry.rotateX(-Math.PI / 2)
		return geometry
	}
	const lid = group()
	add(lid, cap(), shellMetal, 0, BODY.y / 2 - 0.045, 0)
	add(lid, cylinder(0.36, 0.38, 0.05), steel, 0, BODY.y / 2 + 0.02, 0)
	const base = group()
	add(base, cap(), shellMetal, 0, -BODY.y / 2 + 0.045, 0)
	for (let i = 0; i < 5; i++) add(base, new THREE.BoxGeometry(0.5, 0.012, 0.07), blackGloss, 0, -BODY.y / 2 - 0.004, -0.4 + i * 0.2)

	// --- Frente: placa negra, pantalla, botones y puerto
	const face = group()
	const faceZ = BODY.z / 2 + 0.012
	add(face, plate(roundedRect(0.84, 2.66, 0.12), 0.06, 0.018), blackGloss, 0, 0, faceZ)
	const button = (radius: number, x: number, y: number) => {
		const ring = add(face, cylinder(radius + 0.03, radius + 0.03, 0.05), darkMetal, x, y, faceZ + 0.035)
		ring.rotation.x = Math.PI / 2
		const metal = add(face, cylinder(radius * 0.96, radius, 0.09), brushed, x, y, faceZ + 0.06)
		metal.rotation.x = Math.PI / 2
	}
	button(0.21, 0, 1.0)
	button(0.095, -0.17, -0.62)
	button(0.095, 0.17, -0.62)
	add(face, plate(roundedRect(0.34, 0.13, 0.06), 0.02, 0.006), steel, 0, -1.0, faceZ + 0.03)
	add(face, plate(roundedRect(0.27, 0.07, 0.034), 0.022, 0.004), blackGloss, 0, -1.0, faceZ + 0.034)

	const screenCanvas = document.createElement('canvas')
	screenCanvas.width = 512
	screenCanvas.height = 840
	const screenTexture = keep(new THREE.CanvasTexture(screenCanvas))
	screenTexture.colorSpace = THREE.SRGBColorSpace
	screenTexture.anisotropy = 8
	const screenMaterial = keep(new THREE.MeshBasicMaterial({ map: screenTexture, toneMapped: false }))
	add(face, new THREE.PlaneGeometry(0.68, 0.68 * (840 / 512)), screenMaterial, 0, SCREEN_Y - 0.1, faceZ + 0.032)

	// --- Interior: placa electrónica y dos baterías
	const board = group()
	add(board, plate(roundedRect(0.78, 2.5, 0.05), 0.045, 0.008), keep(new THREE.MeshStandardMaterial({ color: '#17114d', metalness: 0.2, roughness: 0.5 })), 0, 0, 0.5)
	const traces = keep(new THREE.MeshStandardMaterial({ map: keep(boardTexture()), metalness: 0.35, roughness: 0.4 }))
	add(board, new THREE.PlaneGeometry(0.74, 2.46), traces, 0, 0, 0.525)
	add(board, plate(roundedRect(0.4, 0.4, 0.03), 0.09, 0.012), blackGloss, 0, 0.5, 0.56)
	add(board, plate(roundedRect(0.3, 0.22, 0.02), 0.07, 0.01), steel, 0.06, -0.35, 0.55)
	add(board, plate(roundedRect(0.2, 0.32, 0.02), 0.07, 0.01), blackGloss, -0.12, -0.85, 0.55)

	const batteries = group()
	for (const z of [-0.5, 0.08]) {
		add(batteries, cylinder(0.27, 0.27, 2.2), wrap, 0, -0.05, z)
		add(batteries, cylinder(0.255, 0.255, 2.32), steel, 0, -0.05, z)
		add(batteries, cylinder(0.1, 0.1, 0.07), steel, 0, 1.14, z)
	}

	// --- Tanque
	const tank = group()
	const tankY = BODY.y / 2 + 0.04
	const tankBase = new THREE.Group()
	tank.add(tankBase)
	add(tankBase, lathe([[0, 0], [0.34, 0], [0.36, 0.04], [0.47, 0.07], [0.49, 0.1], [0.49, 0.3], [0.47, 0.33], [0.5, 0.35], [0.5, 0.44], [0.46, 0.47], [0, 0.47]]), darkMetal, 0, tankY, 0)
	for (let i = 0; i < 18; i++) {
		const angle = (i / 18) * Math.PI * 2
		const slot = add(tankBase, new THREE.BoxGeometry(0.045, 0.12, 0.03), blackGloss, Math.sin(angle) * 0.485, tankY + 0.2, Math.cos(angle) * 0.485)
		slot.rotation.y = angle
	}
	const core = new THREE.Group()
	tank.add(core)
	add(core, lathe([[0, 0], [0.24, 0], [0.24, 0.2], [0.2, 0.24], [0.2, 0.42], [0.13, 0.5], [0.13, 0.68], [0, 0.68]]), steel, 0, tankY + 0.45, 0)
	const glassGroup = new THREE.Group()
	tank.add(glassGroup)
	add(glassGroup, cylinder(0.46, 0.46, 0.6, 56, true), glass, 0, tankY + 0.77, 0)
	const top = new THREE.Group()
	tank.add(top)
	add(top, lathe([[0, 0], [0.47, 0], [0.5, 0.03], [0.5, 0.12], [0.47, 0.15], [0.47, 0.2], [0.49, 0.22], [0.49, 0.3], [0.44, 0.34], [0.3, 0.36], [0, 0.36]]), darkMetal, 0, tankY + 1.05, 0)
	const tip = new THREE.Group()
	tank.add(tip)
	add(tip, lathe([[0.12, 0], [0.26, 0], [0.29, 0.03], [0.27, 0.12], [0.28, 0.3], [0.29, 0.34], [0.26, 0.37], [0.13, 0.37], [0.12, 0.33]]), blackGloss, 0, tankY + 1.4, 0)

	const anchor = (parent: THREE.Object3D, x: number, y: number, z: number) => {
		const point = new THREE.Object3D()
		point.position.set(x, y, z)
		parent.add(point)
		return point
	}
	const anchors: Device['anchors'] = {
		screen: anchor(face, -0.42, -0.8, faceZ),
		board: anchor(board, 0, -1.25, 0.5),
		batteries: anchor(batteries, 0, 1.18, -0.5),
		tank: anchor(top, 0.5, tankY + 1.2, 0),
		base: anchor(base, 0.5, -BODY.y / 2, -0.85),
	}

	const corners: Device['corners'] = {
		screen: [anchor(face, -0.34, SCREEN_Y + 0.458, faceZ + 0.03), anchor(face, 0.34, SCREEN_Y - 0.658, faceZ + 0.03)],
		emblem: [anchor(halves[0], BODY.x / 2 + 0.04, EMBLEM_Y + 0.5, 0), anchor(halves[0], BODY.x / 2 + 0.04, EMBLEM_Y - 0.5, 0)],
	}

	return {
		root,
		anchors,
		corners,
		pose: ({ split, explode, emblem, screen }) => {
			halves[0].position.x = split * 0.95 + explode * 1.75
			halves[1].position.x = -split * 0.95 - explode * 1.75
			face.position.z = explode * 1.75
			board.position.z = explode * 0.75
			batteries.position.z = -explode * 0.55
			lid.position.y = explode * 0.35
			base.position.y = -explode * 0.45
			tank.position.y = explode * 0.65
			glassGroup.position.y = explode * 0.4
			top.position.y = explode * 0.85
			tip.position.y = explode * 1.1
			emblemMaterial.emissiveIntensity = 0.1 + emblem * 1.5
			emblemEdge.emissiveIntensity = emblem * 1.3
			screenMaterial.color.setScalar(screen)
		},
		showScene: (number, total, name) => {
			const ctx = screenCanvas.getContext('2d')!
			const { width, height } = screenCanvas
			ctx.fillStyle = '#04030f'
			ctx.fillRect(0, 0, width, height)
			ctx.textAlign = 'center'
			ctx.textBaseline = 'alphabetic'
			ctx.fillStyle = '#ffffff'
			ctx.font = `700 60px ${textFont}`
			ctx.fillText('SOBRAO', width / 2, 110)
			ctx.font = `900 390px ${displayFont}`
			ctx.fillText(`${number}`, width / 2 - 50, 430)
			ctx.font = `700 64px ${textFont}`
			ctx.textAlign = 'left'
			ctx.fillStyle = '#b9b3ff'
			ctx.fillText(`/${total}`, width / 2 + 50, 430)
			ctx.textAlign = 'center'
			ctx.fillStyle = '#ffffff'
			const label = name.toUpperCase()
			let size = 104
			do ctx.font = `900 ${size}px ${displayFont}`
			while (ctx.measureText(label).width > width - 60 && --size > 40)
			ctx.fillText(label, width / 2, 580)
			// Avance de la historia, donde el equipo real muestra la batería.
			const gap = 12
			const cell = (width - 100 - gap * (total - 1)) / total
			for (let i = 0; i < total; i++) {
				ctx.fillStyle = i < number ? '#ff4f79' : '#2c2660'
				ctx.fillRect(50 + i * (cell + gap), 680, cell, 46)
			}
			screenTexture.needsUpdate = true
		},
		dispose: () => disposables.forEach((thing) => thing.dispose()),
	}
}
