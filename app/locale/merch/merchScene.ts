import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

import { createHangerGeometry, createShirtGeometry, SHIRT_FRAME, SHIRT_LENGTH } from './shirtGeometry'

const SHIRT_COLOR = '#161a63'
/** Alto del menú fijo: la escena se encuadra en lo que queda libre debajo. */
const MENU = 156
const COUNT = 7
const RAIL_Y = 1.02
const NECK_Y = -0.3
const STEP = 1 / 120

export interface MerchScene {
	/** Trae al frente el polo del centro del perchero. */
	inspect: () => void
	close: () => void
	/** Mueve el perchero un polo a la izquierda (-1) o a la derecha (1). */
	slide: (direction: 1 | -1) => void
	/** Media vuelta del polo que se está viendo. */
	turn: () => void
	dispose: () => void
}

interface Options {
	reducedMotion: boolean
	onInspect: (open: boolean) => void
	onReady: () => void
}

function loadImage(src: string): Promise<HTMLImageElement> {
	return new Promise((resolve, reject) => {
		const image = new Image()
		image.onload = () => resolve(image)
		image.onerror = reject
		image.src = src
	})
}

function canvasTexture(width: number, height: number, draw: (ctx: CanvasRenderingContext2D) => void, color = true) {
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	draw(canvas.getContext('2d')!)
	const texture = new THREE.CanvasTexture(canvas)
	if (color) texture.colorSpace = THREE.SRGBColorSpace
	texture.anisotropy = 8
	return texture
}

/** Tela teñida, costuras del dobladillo y de los puños, y el logo a la altura del pecho. */
function shirtTexture(size: number, logo: HTMLImageElement | null) {
	const height = Math.round((size * (SHIRT_FRAME.top - SHIRT_FRAME.bottom)) / (2 * SHIRT_FRAME.x))
	const px = (x: number) => (0.5 + x / (2 * SHIRT_FRAME.x)) * size
	const py = (y: number) => ((SHIRT_FRAME.top - y) / (SHIRT_FRAME.top - SHIRT_FRAME.bottom)) * height
	return canvasTexture(size, height, (ctx) => {
		ctx.fillStyle = SHIRT_COLOR
		ctx.fillRect(0, 0, size, height)
		ctx.strokeStyle = 'rgba(6,8,48,0.55)'
		ctx.lineWidth = size / 700
		ctx.setLineDash([size / 170, size / 400])
		for (const offset of [0.032, 0.04]) {
			ctx.beginPath()
			ctx.moveTo(px(-0.5), py(-SHIRT_LENGTH + offset))
			ctx.lineTo(px(0.5), py(-SHIRT_LENGTH + offset))
			for (const sign of [-1, 1]) {
				ctx.moveTo(px(sign * 0.45), py(-0.75 + offset))
				ctx.lineTo(px(sign * 0.69), py(-0.6 + offset))
			}
			ctx.stroke()
		}
		if (logo) {
			const width = (0.4 / (2 * SHIRT_FRAME.x)) * size
			ctx.drawImage(logo, px(-0.2), py(-0.25), width, (width * logo.height) / logo.width)
		} else {
			// Etiqueta por dentro del cuello.
			ctx.fillStyle = '#eceaff'
			ctx.fillRect(px(-0.028), py(-0.06), px(0.028) - px(-0.028), py(-0.105) - py(-0.06))
		}
	})
}

/** Tejido de punto, para el relieve fino de la tela. */
function knitTexture() {
	const texture = canvasTexture(
		64,
		64,
		(ctx) => {
			ctx.fillStyle = '#777'
			ctx.fillRect(0, 0, 64, 64)
			ctx.lineWidth = 3
			for (let x = 0; x < 64; x += 16) {
				for (let y = -16; y < 80; y += 8) {
					ctx.strokeStyle = '#c4c4c4'
					ctx.beginPath()
					ctx.moveTo(x + 1, y)
					ctx.lineTo(x + 8, y + 8)
					ctx.lineTo(x + 15, y)
					ctx.stroke()
				}
			}
		},
		false
	)
	texture.wrapS = texture.wrapT = THREE.RepeatWrapping
	texture.repeat.set(70, 74)
	return texture
}

const CLOTH_UNIFORMS = /* glsl */ `
uniform vec2 uLag;
uniform float uTwist;
uniform float uRipple;
uniform float uTime;
uniform float uSeed;
`

/** La tela sigue al colgador con retraso: casi nada en los hombros y todo en el dobladillo. */
const CLOTH_VERTEX = /* glsl */ `
float drop = clamp(-position.y / ${SHIRT_LENGTH.toFixed(2)}, 0.0, 1.1);
float soft = drop * drop;
float phase = position.x * 9.0 + position.y * 4.0 + uSeed;
transformed.z += uRipple * soft * sin(phase - uTime * 5.0);
float turn = uTwist * soft;
transformed.xz = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * transformed.xz;
transformed.x += uLag.x * soft;
transformed.z += uLag.y * soft;
transformed.y += dot(uLag, uLag) * soft * 0.35;
`

function clothify(material: THREE.Material, uniforms: Record<string, THREE.IUniform>) {
	material.onBeforeCompile = (shader) => {
		Object.assign(shader.uniforms, uniforms)
		shader.vertexShader = CLOTH_UNIFORMS + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n${CLOTH_VERTEX}`)
	}
	return material
}

interface Item {
	root: THREE.Group
	turner: THREE.Group
	hit: THREE.Mesh
	uniforms: { uLag: { value: THREE.Vector2 }; uTwist: { value: number }; uRipple: { value: number }; uTime: { value: number }; uSeed: { value: number } }
	x: number
	velocity: number
	swing: number
	swingV: number
	tilt: number
	tiltV: number
	yaw: number
	yawV: number
	lagX: number
	lagXV: number
	lagZ: number
	lagZV: number
	/** 0 en el perchero, 1 frente a la cámara. */
	out: number
}

export async function createMerchScene(canvas: HTMLCanvasElement, { reducedMotion, onInspect, onReady }: Options): Promise<MerchScene> {
	const small = window.matchMedia('(max-width: 767px)').matches
	const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
	const logo = await loadImage('/merch/logo.png')

	let quality = Math.min(window.devicePixelRatio, 2)
	// En celular los píxeles se ven de cerca: por debajo de 1.5 el polo se nota borroso.
	const lowest = Math.min(quality, small ? 1.5 : 0.75)
	renderer.setPixelRatio(quality)
	renderer.shadowMap.enabled = true
	renderer.shadowMap.type = THREE.PCFShadowMap
	renderer.toneMapping = THREE.ACESFilmicToneMapping
	renderer.toneMappingExposure = 1.15

	const scene = new THREE.Scene()
	scene.background = new THREE.Color('#0b0930')
	scene.fog = new THREE.Fog('#0b0930', 7, 13)
	const pmrem = new THREE.PMREMGenerator(renderer)
	const environment = pmrem.fromScene(new RoomEnvironment(), 0.04)
	scene.environment = environment.texture
	scene.environmentIntensity = 0.22
	const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40)

	const disposables: Array<{ dispose: () => void }> = [environment, pmrem]
	const keep = <T extends { dispose: () => void }>(thing: T) => {
		disposables.push(thing)
		return thing
	}

	// --- Luces
	const key = new THREE.SpotLight('#fff4ea', 150, 15, 0.66, 0.75, 2)
	key.position.set(-3.4, 3.7, 4)
	key.target.position.set(0, 0, 0)
	key.castShadow = true
	key.shadow.mapSize.setScalar(1024)
	key.shadow.bias = -0.0008
	key.shadow.normalBias = 0.02
	key.shadow.radius = 5
	const rim = new THREE.PointLight('#8f6bff', 22, 8)
	rim.position.set(2.8, 1.4, -0.6)
	const pink = new THREE.PointLight('#ff4f79', 14, 7)
	pink.position.set(-3, 0.3, -0.4)
	scene.add(key, key.target, rim, pink)

	// --- Local
	const wallMaterial = keep(new THREE.MeshStandardMaterial({ color: '#7d6cf0', roughness: 0.85 }))
	const wall = new THREE.Mesh(keep(new THREE.PlaneGeometry(20, 10)), wallMaterial)
	wall.position.set(0, 1.2, -1.7)
	wall.receiveShadow = true
	const floor = new THREE.Mesh(
		keep(new THREE.PlaneGeometry(18, 9)),
		keep(new THREE.MeshStandardMaterial({ color: '#15104f', roughness: 0.28, metalness: 0.15 }))
	)
	floor.rotation.x = -Math.PI / 2
	floor.position.set(0, -1.32, 1.6)
	floor.receiveShadow = true
	scene.add(wall, floor)

	// Letrero de luz con el logo
	const logoTexture = keep(new THREE.Texture(logo))
	logoTexture.colorSpace = THREE.SRGBColorSpace
	logoTexture.needsUpdate = true
	const sign = new THREE.Mesh(
		keep(new THREE.PlaneGeometry(2.3, (2.3 * logo.height) / logo.width)),
		keep(new THREE.MeshBasicMaterial({ map: logoTexture, transparent: true, toneMapped: false }))
	)
	sign.position.set(0, 1.72, -1.62)
	const glowTexture = keep(
		canvasTexture(256, 128, (ctx) => {
			const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
			gradient.addColorStop(0, 'rgba(176,150,255,0.85)')
			gradient.addColorStop(0.45, 'rgba(126,92,255,0.3)')
			gradient.addColorStop(1, 'rgba(90,60,255,0)')
			ctx.setTransform(1, 0, 0, 0.5, 0, 0)
			ctx.fillStyle = gradient
			ctx.fillRect(0, 0, 256, 256)
		})
	)
	const glow = new THREE.Mesh(
		keep(new THREE.PlaneGeometry(5, 2.3)),
		keep(new THREE.MeshBasicMaterial({ map: glowTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }))
	)
	glow.position.set(0, 1.72, -1.66)
	scene.add(glow, sign)

	// Estantes con polos doblados
	const chrome = keep(new THREE.MeshStandardMaterial({ color: '#d9d6ea', metalness: 1, roughness: 0.2, envMapIntensity: 2.6 }))
	const knit = keep(knitTexture())
	const frontTexture = keep(shirtTexture(small ? 1024 : 2048, logo))
	const backTexture = keep(shirtTexture(512, null))
	const boardGeometry = keep(new RoundedBoxGeometry(1.75, 0.045, 0.5, 3, 0.015))
	const boardMaterial = keep(new THREE.MeshStandardMaterial({ color: '#ece9ff', roughness: 0.45 }))
	const ledGeometry = keep(new THREE.BoxGeometry(1.66, 0.012, 0.02))
	const ledMaterial = keep(new THREE.MeshBasicMaterial({ color: '#c9baff', toneMapped: false }))
	const foldedGeometry = keep(new RoundedBoxGeometry(0.44, 0.062, 0.36, 4, 0.03))
	const foldedMaterial = keep(new THREE.MeshStandardMaterial({ color: SHIRT_COLOR, roughness: 0.9 }))
	const stacks: Array<{ group: THREE.Group; pull: number; target: number }> = []
	const stackHits: THREE.Mesh[] = []
	const hitMaterial = keep(new THREE.MeshBasicMaterial({ visible: false }))
	const stackHitGeometry = keep(new THREE.BoxGeometry(0.5, 0.42, 0.45))
	for (const side of [-1, 1]) {
		for (const [level, y] of [-0.72, -0.02, 0.68].entries()) {
			const board = new THREE.Mesh(boardGeometry, boardMaterial)
			board.position.set(side * 2.95, y, -1.42)
			board.castShadow = board.receiveShadow = true
			const led = new THREE.Mesh(ledGeometry, ledMaterial)
			led.position.set(side * 2.95, y - 0.03, -1.2)
			scene.add(board, led)
			for (const [slot, dx] of [-0.52, 0.02, 0.56].entries()) {
				const group = new THREE.Group()
				const pieces = 3 + ((level + slot + (side > 0 ? 1 : 0)) % 3)
				for (let i = 0; i < pieces; i++) {
					const folded = new THREE.Mesh(foldedGeometry, foldedMaterial)
					folded.position.set(Math.sin(i * 7.3 + slot) * 0.008, 0.055 + i * 0.06, Math.cos(i * 5.1 + level) * 0.01)
					folded.rotation.y = Math.sin(i * 3.7 + slot * 2 + level) * 0.035
					folded.castShadow = folded.receiveShadow = true
					group.add(folded)
				}
				const hit = new THREE.Mesh(stackHitGeometry, hitMaterial)
				hit.position.y = 0.2
				hit.userData.stack = stacks.length
				group.add(hit)
				group.position.set(side * 2.95 + dx, y, -1.42)
				scene.add(group)
				stackHits.push(hit)
				stacks.push({ group, pull: 0, target: 0 })
			}
		}
	}

	// --- Perchero
	const tube = (length: number, radius = 0.021) => new THREE.Mesh(keep(new THREE.CylinderGeometry(radius, radius, length, 20)), chrome)
	const rail = tube(4.5)
	rail.rotation.z = Math.PI / 2
	rail.position.y = RAIL_Y
	scene.add(rail)
	for (const side of [-1, 1]) {
		const post = tube(2.34)
		post.position.set(side * 2.2, RAIL_Y - 1.17, 0)
		const foot = tube(0.9)
		foot.rotation.x = Math.PI / 2
		foot.position.set(side * 2.2, -1.29, 0)
		scene.add(post, foot)
		for (const part of [rail, post, foot]) part.castShadow = true
	}

	const hangerGeometry = keep(createHangerGeometry(NECK_Y))
	const hitGeometry = keep(new THREE.BoxGeometry(1.1, 1.75, 0.3))
	const cloth = { roughness: 0.92, bumpMap: knit, bumpScale: 0.6 }
	const shirts = [1.3, 4.1, 7.7].map((seed) => {
		const geometry = createShirtGeometry(seed)
		Object.values(geometry).forEach(keep)
		return geometry
	})

	const items: Item[] = Array.from({ length: COUNT }, (_, i) => {
		const uniforms: Item['uniforms'] = {
			uLag: { value: new THREE.Vector2() },
			uTwist: { value: 0 },
			uRipple: { value: 0.004 },
			uTime: { value: 0 },
			uSeed: { value: i * 1.9 },
		}
		const root = new THREE.Group()
		const turner = new THREE.Group()
		const hanger = new THREE.Mesh(hangerGeometry, chrome)
		hanger.castShadow = true
		turner.add(hanger)
		const geometry = shirts[i % shirts.length]
		const materials = {
			front: new THREE.MeshStandardMaterial({ ...cloth, map: frontTexture, side: THREE.DoubleSide }),
			back: new THREE.MeshStandardMaterial({ ...cloth, map: backTexture, side: THREE.DoubleSide }),
			collar: new THREE.MeshStandardMaterial({ ...cloth, color: SHIRT_COLOR }),
		}
		const depth = keep(clothify(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), uniforms))
		for (const part of ['back', 'front', 'collar'] as const) {
			const mesh = new THREE.Mesh(geometry[part], keep(clothify(materials[part], uniforms)))
			mesh.position.y = NECK_Y
			mesh.castShadow = mesh.receiveShadow = true
			mesh.customDepthMaterial = depth
			mesh.frustumCulled = false
			turner.add(mesh)
		}
		const hit = new THREE.Mesh(hitGeometry, hitMaterial)
		hit.position.y = NECK_Y - 0.72
		hit.userData.item = i
		turner.add(hit)
		root.add(turner)
		scene.add(root)
		return { root, turner, hit, uniforms, x: 0, velocity: 0, swing: 0, swingV: 0, tilt: 0, tiltV: 0, yaw: 0, yawV: 0, lagX: 0, lagXV: 0, lagZ: 0, lagZV: 0, out: 0 }
	})

	// --- Estado
	const middle = (COUNT - 1) / 2
	let scroll = middle
	let scrollTarget = middle
	let selected = -1
	let spin = 0
	let spinTarget = 0
	let time = 0
	let focusX = 0
	const home = new THREE.Vector3()
	const front = new THREE.Vector3()
	const look = new THREE.Vector3()

	// Los de los lados se juntan hacia el extremo y se ponen de canto, siempre dentro del tubo.
	const beyond = (offset: number) => 1 - Math.exp(-Math.max(0, Math.abs(offset) - 1) / 2.6)
	const railX = (offset: number) => Math.sign(offset) * (Math.min(1, Math.abs(offset)) * 0.86 + beyond(offset) * 1.35)
	const railYaw = (offset: number) => -Math.sign(offset) * (Math.min(1, Math.abs(offset)) * 1.0 + beyond(offset) * 0.45)

	items.forEach((item, i) => {
		item.x = railX(i - scroll)
		item.yaw = railYaw(i - scroll)
	})

	const step = (dt: number) => {
		time += dt
		scroll += (scrollTarget - scroll) * (1 - Math.exp(-dt * 7))
		spin += (spinTarget - spin) * (1 - Math.exp(-dt * 9))
		for (const [i, item] of items.entries()) {
			const offset = i - scroll
			const x = railX(offset)
			const velocity = (x - item.x) / dt
			const acceleration = THREE.MathUtils.clamp((velocity - item.velocity) / dt, -40, 40)
			item.x = x
			item.velocity = velocity

			const chosen = i === selected
			item.out += ((chosen ? 1 : 0) - item.out) * (1 - Math.exp(-dt * 5.5))
			const breeze = reducedMotion ? 0 : Math.sin(time * 0.9 + i * 1.3) * 0.16 + Math.sin(time * 2.1 + i * 2.7) * 0.07

			// Péndulo del colgador sobre el tubo (gravedad, roce y el tirón del perchero).
			const swingA = -30 * item.swing - 2.1 * item.swingV - acceleration * 0.4 + breeze
			item.swingV += swingA * dt
			item.swing += item.swingV * dt
			const tiltA = -34 * item.tilt - 2.6 * item.tiltV + breeze * 0.5
			item.tiltV += tiltA * dt
			item.tilt += item.tiltV * dt
			// El gancho gira sobre sí mismo hasta su ángulo de reposo.
			const yawTarget = THREE.MathUtils.lerp(railYaw(offset), spin, item.out)
			const yawA = 42 * (yawTarget - item.yaw) - 5.2 * item.yawV
			item.yawV += yawA * dt
			item.yaw += item.yawV * dt
			// La tela llega después que el colgador y se pasa un poco de largo.
			item.lagXV += (-46 * item.lagX - 4.2 * item.lagXV - swingA * 0.42) * dt
			item.lagX += item.lagXV * dt
			item.lagZV += (-46 * item.lagZ - 4.2 * item.lagZV - tiltA * 0.42) * dt
			item.lagZ += item.lagZV * dt
		}
	}

	const place = () => {
		for (const item of items) {
			const out = THREE.MathUtils.smoothstep(item.out, 0, 1)
			home.set(item.x, RAIL_Y, 0)
			item.root.position.lerpVectors(home, front, out)
			// Al salir del perchero, el gancho primero sube para soltarse del tubo.
			item.root.position.y += Math.sin(Math.PI * out) * 0.12
			item.root.rotation.z = THREE.MathUtils.clamp(item.swing, -0.6, 0.6)
			item.root.rotation.x = THREE.MathUtils.clamp(item.tilt, -0.4, 0.4)
			item.turner.rotation.y = item.yaw
			const cos = Math.cos(item.yaw)
			const sin = Math.sin(item.yaw)
			const lagX = THREE.MathUtils.clamp(item.lagX, -0.45, 0.45)
			const lagZ = THREE.MathUtils.clamp(item.lagZ, -0.35, 0.35)
			item.uniforms.uLag.value.set(lagX * cos - lagZ * sin, lagX * sin + lagZ * cos)
			item.uniforms.uTwist.value = THREE.MathUtils.clamp(item.yawV * 0.075, -0.6, 0.6)
			const energy = Math.abs(item.swingV) + Math.abs(item.yawV) * 0.35 + Math.abs(item.tiltV)
			item.uniforms.uRipple.value += (0.004 + Math.min(0.028, energy * 0.014) - item.uniforms.uRipple.value) * 0.08
			item.uniforms.uTime.value = time
		}
		for (const stack of stacks) {
			stack.pull += (stack.target - stack.pull) * 0.14
			stack.group.position.z = -1.42 + stack.pull * 0.16
		}
	}

	// --- Cámara: en pantallas anchas el perchero deja sitio al texto de la izquierda.
	const resize = () => {
		const { clientWidth: width, clientHeight: height } = canvas
		if (!width || !height) return
		renderer.setSize(width, height, false)
		const free = height - MENU
		const aspect = width / free
		camera.aspect = width / height
		camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan((Math.tan(THREE.MathUtils.degToRad(16)) * height) / free))
		camera.setViewOffset(width, height, 0, -MENU / 2, width, height)
		const wide = aspect > 1.15
		// En vertical el título ocupa el sitio del letrero.
		sign.visible = wide
		const distance = wide ? 6.3 : Math.min(8.2, 5.1 + Math.max(0, 0.72 - aspect) * 5)
		focusX = wide ? -Math.min(1.35, aspect * 0.62) : 0
		camera.position.set(focusX * 0.72, wide ? 0.34 : 0.42, distance)
		look.set(focusX, wide ? 0.32 : 0.3, 0)
		camera.lookAt(look)
		camera.updateProjectionMatrix()
		front.set(0, RAIL_Y + 0.1, wide ? 1.25 : 0.8)
	}
	const resizeObserver = new ResizeObserver(resize)
	resizeObserver.observe(canvas)
	resize()

	// --- Gestos
	const raycaster = new THREE.Raycaster()
	const pointer = new THREE.Vector2()
	let drag: { x: number; y: number; scroll: number; spin: number; moved: boolean } | null = null
	let lastX = 0
	let lastTime = 0
	let fling = 0

	const pick = (event: PointerEvent) => {
		const bounds = canvas.getBoundingClientRect()
		pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1)
		raycaster.setFromCamera(pointer, camera)
		const hit = raycaster.intersectObjects([...items.map((item) => item.hit), ...stackHits], false)[0]?.object
		return { item: (hit?.userData.item as number | undefined) ?? -1, stack: (hit?.userData.stack as number | undefined) ?? -1 }
	}
	const select = (index: number) => {
		if (selected === index) return
		if (index >= 0) {
			scrollTarget = index
			spin = spinTarget = 0
			items[index].tiltV += 1.1
		} else if (selected >= 0) {
			items[selected].tiltV -= 0.9
		}
		selected = index
		onInspect(index >= 0)
	}
	const nearest = () => THREE.MathUtils.clamp(Math.round(scrollTarget), 0, COUNT - 1)

	const onDown = (event: PointerEvent) => {
		if (event.button !== 0) return
		drag = { x: event.clientX, y: event.clientY, scroll: scrollTarget, spin: spinTarget, moved: false }
		lastX = event.clientX
		lastTime = event.timeStamp
		fling = 0
		canvas.setPointerCapture(event.pointerId)
	}
	const onMove = (event: PointerEvent) => {
		const dx = event.clientX - lastX
		const dt = Math.max(1, event.timeStamp - lastTime)
		lastX = event.clientX
		lastTime = event.timeStamp
		if (drag) {
			const total = event.clientX - drag.x
			if (Math.abs(total) > 6) drag.moved = true
			if (!drag.moved) return
			canvas.style.cursor = 'grabbing'
			fling = dx / dt
			if (selected >= 0) spinTarget = drag.spin + total * 0.011
			else scrollTarget = THREE.MathUtils.clamp(drag.scroll - total / (small ? 95 : 170), -0.35, COUNT - 0.65)
			return
		}
		if (event.pointerType !== 'mouse') return
		const hit = pick(event)
		canvas.style.cursor = hit.item >= 0 || hit.stack >= 0 ? 'pointer' : 'grab'
		stacks.forEach((stack, i) => (stack.target = i === hit.stack ? 1 : 0))
		if (hit.item >= 0) {
			// Rozar un polo con el mouse lo empuja.
			const push = THREE.MathUtils.clamp(dx / dt, -2, 2)
			items[hit.item].swingV += push * 0.16
			items[hit.item].yawV += push * 0.5
		}
	}
	const onUp = (event: PointerEvent) => {
		if (!drag) return
		const { moved } = drag
		drag = null
		canvas.style.cursor = 'grab'
		if (!moved) {
			const hit = pick(event)
			if (selected >= 0) {
				if (hit.item !== selected) select(-1)
			} else if (hit.item >= 0) select(hit.item)
			else if (hit.stack >= 0) select(nearest())
			return
		}
		if (selected >= 0) spinTarget += fling * 0.9
		else {
			scrollTarget = Math.round(THREE.MathUtils.clamp(scrollTarget - fling * 0.9, 0, COUNT - 1))
		}
	}
	const onCancel = () => {
		drag = null
		scrollTarget = nearest()
	}
	const onLeave = () => stacks.forEach((stack) => (stack.target = 0))
	canvas.addEventListener('pointerdown', onDown)
	canvas.addEventListener('pointermove', onMove)
	canvas.addEventListener('pointerup', onUp)
	canvas.addEventListener('pointercancel', onCancel)
	canvas.addEventListener('pointerleave', onLeave)

	// --- Bucle: se detiene cuando el perchero no está a la vista.
	let previous = 0
	let pending = 0
	let slow = 0
	let measured = 0
	let running = 0
	const frame = (now: number) => {
		const elapsed = previous ? (now - previous) / 1000 : 0
		pending = Math.min(0.1, pending + elapsed)
		previous = now
		while (pending >= STEP) {
			step(STEP)
			pending -= STEP
		}
		place()
		renderer.render(scene, camera)
		// Baja la resolución solo si de verdad va lento (menos de 25 cuadros por segundo).
		// Un iPhone en modo de bajo consumo se queda en 30 a propósito: eso no cuenta.
		// El primer segundo y medio tampoco: la página todavía está cargando.
		running += elapsed
		if (running > 1.5 && elapsed > 0 && elapsed < 0.25) {
			slow += elapsed
			if (++measured === 40) {
				if (slow / measured > 0.04 && quality > lowest) {
					quality = Math.max(lowest, quality * 0.8)
					renderer.setPixelRatio(quality)
				}
				slow = measured = 0
			}
		}
	}
	const visibility = new IntersectionObserver(([entry]) => {
		previous = slow = measured = running = 0
		renderer.setAnimationLoop(entry.isIntersecting ? frame : null)
	})
	place()
	await renderer.compileAsync(scene, camera)
	renderer.render(scene, camera)
	visibility.observe(canvas)
	if (!reducedMotion) items.forEach((item, i) => (item.swingV = 0.55 * Math.cos(i * 1.7)))
	onReady()

	return {
		inspect: () => select(nearest()),
		close: () => select(-1),
		slide: (direction) => {
			scrollTarget = THREE.MathUtils.clamp(Math.round(scrollTarget) + direction, 0, COUNT - 1)
		},
		turn: () => {
			spinTarget = (Math.round(spinTarget / Math.PI) + 1) * Math.PI
		},
		dispose: () => {
			visibility.disconnect()
			resizeObserver.disconnect()
			renderer.setAnimationLoop(null)
			canvas.removeEventListener('pointerdown', onDown)
			canvas.removeEventListener('pointermove', onMove)
			canvas.removeEventListener('pointerup', onUp)
			canvas.removeEventListener('pointercancel', onCancel)
			canvas.removeEventListener('pointerleave', onLeave)
			disposables.forEach((thing) => thing.dispose())
			renderer.dispose()
		},
	}
}
