import * as THREE from 'three'

import { createBackdrop } from './backdrop'
import { createDevice, EMBLEM_Y, SCREEN_Y, type DevicePose } from './deviceModel'
import { createStorefront, type StoryProduct } from './storefront'
import { STORY, SYSTEM_PARTS } from './story'

const FOV = 28
/** Alto visible por cada unidad de distancia. */
const VIEW = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2))
const LAST = STORY.length - 1

interface Shot extends DevicePose {
	yaw: number
	pitch: number
	roll: number
	distance: number
	/** Punto del equipo que queda centrado. */
	y: number
	/** Intensidad general de la luz. */
	light: number
}

/**
 * Guion de cámara: cada clave está en un avance (0 = primera escena, 5 = última).
 * Lo que no se indica se hereda de la clave anterior. En los números enteros todo descansa.
 */
const SCRIPT: Array<{ at: number } & Partial<Shot>> = [
	{ at: 0, yaw: -0.92, pitch: 0.12, roll: -0.2, distance: 14.6, y: 0.72, light: 1, split: 0, explode: 0, emblem: 0.75, screen: 1 },
	{ at: 0.35, yaw: -0.62, pitch: 0.1, roll: -0.05, distance: 13.4, emblem: 1 },
	{ at: 1, yaw: -0.5, pitch: 0.14, roll: 0, distance: 15, light: 1.1, split: 1 },
	{ at: 1.5, yaw: -1.05, pitch: 0.06, distance: 11, y: 0.3, split: 0 },
	{ at: 2, yaw: -1.42, pitch: 0.02, roll: -0.08, distance: 6.6, y: EMBLEM_Y, light: 1.25, emblem: 0.9, screen: 0.8 },
	{ at: 2.5, yaw: -1.57, pitch: 0, roll: 0, distance: 2.6 },
	// Al otro lado de la «S»: el equipo llega desde el fondo y se desarma.
	{ at: 2.5, yaw: -4.2, pitch: 0.7, roll: 0.5, distance: 90, y: 0.85, light: 1.15, emblem: 0.8, screen: 1 },
	{ at: 2.72, yaw: -2, pitch: 0.45, roll: 0.15, distance: 30, explode: 0.12 },
	{ at: 3, yaw: -0.72, pitch: 0.3, roll: 0, distance: 19.5, explode: 1 },
	{ at: 3.4, yaw: -0.12, pitch: 0.05, distance: 9, y: SCREEN_Y, explode: 0 },
	{ at: 3.62, yaw: 0, pitch: 0, distance: 4.4, y: SCREEN_Y - 0.1, light: 0.8 },
	{ at: 4, distance: 3.2 },
	{ at: 4.38, distance: 4.4, explode: 0 },
	{ at: 4.6, yaw: -2.6, pitch: 0.16, distance: 16, y: 0.72, light: 1.1, explode: 0.55 },
	{ at: 4.74, yaw: -4.4, distance: 14, explode: 0, emblem: 1 },
	{ at: 5, yaw: -0.85 - Math.PI * 2, pitch: 0.05, distance: 14.6, light: 1.35 },
]

/**
 * En pantallas verticales el equipo va arriba y el texto abajo: ancho, alto y centro
 * del trozo de equipo que debe caber entre el menú y el texto, y alto del menú.
 */
const TALL = [
	{ width: 3.2, height: 5.3, y: 0.92, menu: 116 },
	{ width: 4.7, height: 5.4, y: 0.92, menu: 64 },
	{ width: 1.5, height: 2.5, y: -0.4, menu: 64 },
	{ width: 6.6, height: 8, y: 1.15, menu: 64 },
	{ width: 1.1, height: 2.75, y: SCREEN_Y - 0.1, menu: 64 },
	{ width: 2.6, height: 5.2, y: 0.92, menu: 64 },
]

const mix = (from: number, to: number, t: number) => from + (to - from) * t

type Key = Shot & { at: number; center: number }
type Framing = { distance: number; center: number; y: number; bottom: number }

function buildKeys(framing: Framing[] | null, center: number): Key[] {
	let previous = {} as Key
	return SCRIPT.map((entry) => {
		const key: Key = { ...previous, ...entry, center }
		previous = { ...key }
		if (framing) {
			const near = framing[Math.min(LAST, Math.round(entry.at))]
			key.center = near.center
			if (Number.isInteger(entry.at) && entry.at !== 4) Object.assign(key, { distance: near.distance, y: near.y })
		}
		return key
	})
}

const TRACKS = ['yaw', 'pitch', 'roll', 'distance', 'y', 'light', 'split', 'explode', 'emblem', 'screen', 'center'] as const

/** Curva suave que pasa por todas las claves sin frenar en las intermedias. */
function shotAt(keys: Key[], progress: number): Key {
	let i = 0
	while (i < keys.length - 2 && keys[i + 1].at <= progress) i++
	const [a, b] = [keys[i], keys[i + 1]]
	const span = b.at - a.at
	const t = Math.min(1, Math.max(0, (progress - a.at) / span))
	const slope = (k: number, track: (typeof TRACKS)[number]) => {
		const [before, key, after] = [keys[k - 1], keys[k], keys[k + 1]]
		if (!before || !after || Number.isInteger(key.at) || before.at === key.at || after.at === key.at) return 0
		const into = (key[track] - before[track]) / (key.at - before.at)
		const out = (after[track] - key[track]) / (after.at - key.at)
		return into * out > 0 ? (2 * into * out) / (into + out) : 0
	}
	const shot = { at: progress } as Key
	for (const track of TRACKS) {
		const [t2, t3] = [t * t, t * t * t]
		shot[track] =
			(2 * t3 - 3 * t2 + 1) * a[track] + (t3 - 2 * t2 + t) * span * slope(i, track) + (3 * t2 - 2 * t3) * b[track] + (t3 - t2) * span * slope(i + 1, track)
	}
	return shot
}

export interface DeviceScene {
	dispose: () => void
}

interface Options {
	reducedMotion: boolean
	products: StoryProduct[]
	getProgress: () => number
	/** Textos de cada escena: en vertical marcan hasta dónde puede bajar el equipo. */
	texts: Array<HTMLElement | null>
	/** Etiquetas de la escena «Hecho en casa», en el orden de SYSTEM_PARTS. */
	labels: Array<HTMLElement | null>
	/** Recorrido del pedido entre las piezas: contenedor, línea tenue, línea encendida y pulso. */
	route: { root: SVGSVGElement; line: SVGPathElement; lit: SVGPathElement; pulse: SVGCircleElement }
	onReady: () => void
}

/** Estudio oscuro con luces de la marca: de ahí salen los filos lila y celeste del metal. */
function studio() {
	const scene = new THREE.Scene()
	const geometry = new THREE.PlaneGeometry(1, 1)
	const materials: THREE.Material[] = []
	const light = (color: string, power: number, position: [number, number, number], size: [number, number]) => {
		const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide })
		materials.push(material)
		const mesh = new THREE.Mesh(geometry, material)
		mesh.position.set(...position)
		mesh.scale.set(size[0], size[1], 1)
		mesh.lookAt(0, 0, 0)
		scene.add(mesh)
	}
	const room = new THREE.MeshBasicMaterial({ color: '#17153a', side: THREE.BackSide })
	const roomGeometry = new THREE.SphereGeometry(20, 24, 16)
	scene.add(new THREE.Mesh(roomGeometry, room))
	light('#c58bff', 9, [-8, 2, 3], [2.2, 12])
	light('#4fa8ff', 8, [7, 0, -5], [2, 12])
	light('#ffffff', 5, [3, 9, 5], [7, 3])
	light('#a9a4ff', 2.6, [7, 1, 8], [4, 7])
	light('#d6d3ea', 2.4, [9, 1.5, 1.5], [7, 7])
	light('#ff6f96', 3, [-5, -6, 5], [6, 1.6])
	return {
		scene,
		dispose: () => {
			geometry.dispose()
			roomGeometry.dispose()
			room.dispose()
			materials.forEach((material) => material.dispose())
		},
	}
}

export async function createDeviceScene(canvas: HTMLCanvasElement, { reducedMotion, products, getProgress, texts, labels, route, onReady }: Options): Promise<DeviceScene> {
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' })
	// Nitidez fija: bajarla sobre la marcha se nota más que perder algún cuadro.
	const dpr = Math.min(window.devicePixelRatio, 2)
	renderer.setPixelRatio(dpr)
	renderer.toneMapping = THREE.ACESFilmicToneMapping
	renderer.toneMappingExposure = 1.1

	const styles = getComputedStyle(document.documentElement)
	const displayFont = `${styles.getPropertyValue('--font-thunder') || 'Impact'}, Impact, sans-serif`
	const textFont = `${styles.getPropertyValue('--font-satoshi') || 'system-ui'}, system-ui, sans-serif`
	await Promise.all([document.fonts.load(`900 80px ${displayFont}`), document.fonts.load(`700 60px ${textFont}`)]).catch(() => {})

	const scene = new THREE.Scene()
	const pmrem = new THREE.PMREMGenerator(renderer)
	const set = studio()
	const environment = pmrem.fromScene(set.scene, 0.02)
	scene.environment = environment.texture
	set.dispose()
	renderer.autoClear = false

	const key = new THREE.DirectionalLight('#ffffff', 2)
	key.position.set(4, 5, 7)
	const sweep = new THREE.PointLight('#c9a6ff', 0, 14)
	scene.add(key, sweep)

	const device = createDevice(displayFont, textFont)
	// El soporte se voltea para dibujar el reflejo en el piso.
	const mount = new THREE.Group()
	mount.add(device.root)
	scene.add(mount)
	const backdrop = createBackdrop(displayFont)
	const storefront = createStorefront(products, textFont, (texture) => renderer.initTexture(texture))

	const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 140)
	let tall = false
	let width = 1
	let height = 1
	let framing: Framing[] = []
	let keys: Key[] = buildKeys(null, 0)
	let pillWidths: number[] = []
	const resize = () => {
		if (!canvas.clientWidth || !canvas.clientHeight) return
		width = canvas.clientWidth
		height = canvas.clientHeight
		renderer.setSize(width, height, false)
		camera.aspect = width / height
		tall = width < 1024
		framing = TALL.map((shot, i) => {
			const text = texts[i]
			const bottom = text ? height - (text.parentElement!.offsetHeight - text.offsetTop) - 16 : height / 2
			const free = Math.max(120, bottom - shot.menu)
			const perPixel = Math.max(shot.height / free, shot.width / (width - 24))
			return { distance: (perPixel * height) / VIEW, center: shot.menu + free / 2, y: shot.y, bottom }
		})
		// En pantallas anchas ocupa la derecha, centrado en lo que deja libre el menú.
		keys = buildKeys(tall ? framing : null, height / 2 + 28)
		pillWidths = labels.map((label) => (label?.lastElementChild as HTMLElement | null)?.offsetWidth ?? 0)
		camera.updateProjectionMatrix()
		backdrop.resize(width, height, dpr, tall)
		storefront.resize(width, height, tall ? width / 2 : width * 0.71, tall ? framing[4].center : height / 2 + 28, tall)
		route.root.setAttribute('viewBox', `0 0 ${width} ${height}`)
	}
	const resizeObserver = new ResizeObserver(resize)
	resizeObserver.observe(canvas)
	resize()

	const pointer = { x: 0, y: 0 }
	const lean = { x: 0, y: 0 }
	const onPointer = (event: PointerEvent) => {
		if (event.pointerType !== 'mouse') return
		pointer.x = (event.clientX / window.innerWidth) * 2 - 1
		pointer.y = (event.clientY / window.innerHeight) * 2 - 1
	}
	if (!reducedMotion) window.addEventListener('pointermove', onPointer, { passive: true })

	// En pantallas táctiles el encaje del navegador es más brusco: se sigue con más calma.
	const follow = window.matchMedia('(pointer: coarse)').matches ? 5 : 9
	let progress = getProgress()
	let time = 0
	let routeTime = 0
	let shown = -1
	const points = SYSTEM_PARTS.map(() => new THREE.Vector3())
	const a = new THREE.Vector3()
	const b = new THREE.Vector3()
	/** Pasa un punto del mundo a píxeles, con el origen abajo a la izquierda. */
	const toPixels = (target: THREE.Vector3) => target.project(camera).set(((target.x + 1) / 2) * width, ((target.y + 1) / 2) * height, 0)
	const pixelsOf = (object: THREE.Object3D, target: THREE.Vector3) => toPixels(object.getWorldPosition(target))

	const drawRoute = (dt: number) => {
		const visible = THREE.MathUtils.clamp(1.4 - Math.abs(progress - 3) * 5, 0, 1)
		route.root.style.opacity = `${visible}`
		labels.forEach((label) => label && (label.style.opacity = `${visible}`))
		if (!visible) {
			routeTime = 0
			return
		}
		routeTime += dt
		const stops = SYSTEM_PARTS.length - 1
		// Un pedido recorre las cinco piezas, descansa y vuelve a empezar.
		const travel = reducedMotion ? stops : Math.min(stops, Math.max(0, ((routeTime % 6.4) - 0.5) * 0.95))
		const from = Math.min(stops - 1, Math.floor(travel))
		const local = THREE.MathUtils.smoothstep(travel - from, 0.12, 0.88)
		device.anchors[SYSTEM_PARTS[from].part].getWorldPosition(a)
		device.anchors[SYSTEM_PARTS[from + 1].part].getWorldPosition(b)
		if (!reducedMotion) {
			sweep.position.lerpVectors(a, b, local)
			sweep.position.z += 1.1
			sweep.intensity = 34 * visible
		}
		let path = ''
		SYSTEM_PARTS.forEach(({ part }, i) => {
			const spot = pixelsOf(device.anchors[part], points[i])
			const [x, y] = [spot.x, height - spot.y]
			path += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`
			const label = labels[i]
			if (!label) return
			label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
			label.toggleAttribute('data-on', travel >= i - 0.1)
			// El nombre va a un lado del punto, sin salirse nunca de la pantalla.
			const pill = label.lastElementChild as HTMLElement
			const side = part === 'board' || part === 'tank' || part === 'base' ? 12 : -12 - pillWidths[i]
			pill.style.left = `${(THREE.MathUtils.clamp(x + side, 8, width - 8 - pillWidths[i]) - x).toFixed(1)}px`
		})
		const lengths = points.slice(1).map((spot, i) => Math.hypot(spot.x - points[i].x, spot.y - points[i].y))
		const total = lengths.reduce((sum, length) => sum + length, 0) || 1
		const done = lengths.slice(0, from).reduce((sum, length) => sum + length, 0) + lengths[from] * local
		route.line.setAttribute('d', path)
		route.lit.setAttribute('d', path)
		route.lit.style.strokeDashoffset = `${1 - done / total}`
		route.pulse.setAttribute('cx', `${mix(points[from].x, points[from + 1].x, local)}`)
		route.pulse.setAttribute('cy', `${height - mix(points[from].y, points[from + 1].y, local)}`)
	}

	const draw = (dt: number) => {
		time += dt
		const shot = shotAt(keys, progress)
		const current = Math.min(LAST, Math.max(0, Math.round(progress)))
		if (current !== shown) {
			shown = current
			device.showScene(current + 1, STORY.length, STORY[current].name)
		}
		const focus = { x: tall ? width / 2 : width * 0.71, y: height - shot.center }
		camera.setViewOffset(width, height, width / 2 - focus.x, height / 2 - shot.center, width, height)

		// Encendido: primero un filo de luz que recorre el metal, después la «S» y la pantalla.
		const on = reducedMotion ? 1 : THREE.MathUtils.smoothstep(time, 0.9, 2.4)
		const pass = reducedMotion ? 1 : Math.min(1, time / 2.2)
		sweep.position.set(mix(-3.5, 3.5, pass), mix(-2.5, 4, pass), 2.6)
		sweep.intensity = reducedMotion ? 0 : Math.sin(Math.PI * pass) * 60
		const flicker = on < 1 && on > 0.15 ? 0.75 + 0.25 * Math.sin(time * 46) : 1

		// Sacudida al encajar las piezas, justo antes del estallido.
		const since = progress - 4.74
		const shake = since > 0 && since < 0.2 && !reducedMotion ? (1 - since / 0.2) * Math.sin(since * 190) * 0.07 : 0
		scene.environmentIntensity = shot.light * mix(0.1, 1, on)
		key.intensity = 1.7 * shot.light * on
		device.pose({ split: shot.split, explode: shot.explode, emblem: shot.emblem * on * flicker, screen: shot.screen * on * flicker })

		lean.x += (pointer.x - lean.x) * (1 - Math.exp(-dt * 4))
		lean.y += (pointer.y - lean.y) * (1 - Math.exp(-dt * 4))
		// Cerca de la pantalla el equipo se queda quieto para que se pueda entrar en ella.
		const loose = THREE.MathUtils.smoothstep(Math.abs(progress - 4), 0.35, 0.7)
		const float = reducedMotion ? 0 : Math.sin(time * 0.9) * 0.045 * loose
		mount.scale.y = 1
		mount.position.y = 0
		device.root.rotation.set(shot.pitch + lean.y * 0.07 * loose, shot.yaw + lean.x * 0.16 * loose, shot.roll + float * 0.25, 'ZXY')
		device.root.position.set(shake, float - shot.y + shake, 0)
		camera.position.set(0, 0, shot.distance)
		camera.updateMatrixWorld()
		mount.updateMatrixWorld(true)
		drawRoute(dt)

		const [top, bottom] = device.corners.emblem.map((corner, i) => pixelsOf(corner, i ? b : a))
		const emblem = { x: (top.x + bottom.x) / 2, y: (top.y + bottom.y) / 2, height: Math.hypot(top.x - bottom.x, top.y - bottom.y) }
		const [first, second] = device.corners.screen.map((corner, i) => pixelsOf(corner, i ? b : a))
		const screen = { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2, width: Math.abs(second.x - first.x), height: Math.abs(second.y - first.y) }

		// El piso solo aparece cuando el equipo está entero y en pantallas anchas.
		const strength = tall ? 0 : progress < 1 ? on * THREE.MathUtils.clamp(1 - progress * 6, 0, 1) : THREE.MathUtils.clamp((progress - 4.96) * 40, 0, 1)
		const ground = -shot.y - (progress < 1 ? 1.98 : 1.68)
		const floor = strength > 0 ? { y: toPixels(a.set(0, ground, 0)).y, strength } : null
		const parts = backdrop.update(
			{ progress, time: reducedMotion ? 0 : time, on, pass: reducedMotion ? 2 : pass * 1.2, pointer: lean, focus, emblem, screen, floor, textTop: tall ? height - framing[4].bottom - 8 : null },
			reducedMotion ? 99 : dt
		)

		renderer.clear()
		renderer.render(backdrop.back, backdrop.camera)
		if (parts.portal < 1) {
			if (floor) {
				mount.scale.y = -1
				mount.position.y = 2 * ground
				renderer.render(scene, camera)
				renderer.clearDepth()
				renderer.render(backdrop.fogScene, backdrop.camera)
				mount.scale.y = 1
				mount.position.y = 0
			}
			renderer.render(scene, camera)
		}
		if (parts.portal > 0 || parts.letter) renderer.render(backdrop.front, backdrop.camera)
		if (parts.portal > 0) {
			renderer.clearDepth()
			storefront.update(reducedMotion ? 0 : time, reducedMotion ? 99 : dt, parts.portal, lean, tall)
			renderer.render(storefront.scene, storefront.camera)
			if (parts.fog) renderer.render(backdrop.fogScene, backdrop.camera)
		}
	}

	let previous = 0
	const frame = (now: number) => {
		const dt = previous ? Math.min(0.1, (now - previous) / 1000) : 0
		previous = now
		const goal = getProgress()
		progress = reducedMotion ? Math.round(goal) : progress + (goal - progress) * (1 - Math.exp(-dt * follow))
		if (Math.abs(goal - progress) < 0.0005) progress = goal
		draw(dt)
	}
	// Se detiene cuando la historia no está a la vista.
	const visibility = new IntersectionObserver(([entry]) => {
		previous = 0
		renderer.setAnimationLoop(entry.isIntersecting ? frame : null)
	})
	await renderer.compileAsync(scene, camera)
	// Un cuadro de cada momento, todavía sin mostrar, para que nada se trabe la primera vez.
	for (progress of [0.6, 1.5, 2.3, 3, 3.7, 4.2, 4.8, 5]) draw(0)
	progress = getProgress()
	draw(0)
	visibility.observe(canvas)
	onReady()

	return {
		dispose: () => {
			visibility.disconnect()
			resizeObserver.disconnect()
			renderer.setAnimationLoop(null)
			window.removeEventListener('pointermove', onPointer)
			device.dispose()
			backdrop.dispose()
			storefront.dispose()
			environment.dispose()
			pmrem.dispose()
			renderer.dispose()
		},
	}
}
