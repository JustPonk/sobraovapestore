import * as THREE from 'three'

import { S_OUTLINE } from './deviceModel'
import { STORY } from './story'

/**
 * El mundo detrás del equipo: un fondo animado por escena, los cambios de escena con
 * la estrella y la «S» del logo, y los paneles de «Dos socios».
 * Todo se mide en píxeles de pantalla, con el origen abajo a la izquierda.
 */

const VERTEX = /* glsl */ `
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`

const FRAGMENT = /* glsl */ `
precision highp float;
uniform int uScene;
uniform vec3 uColor;
uniform float uTime, uDpr, uOn, uSweep, uSplit, uReveal, uLine, uRows;
uniform vec2 uSize, uFocus, uPointer, uWordSize, uTickerSize;
uniform vec3 uFog;
uniform sampler2D uWord, uTicker;

float glow(vec2 p, vec2 c, float r) { vec2 d = (p - c) / r; return exp(-dot(d, d)); }
float line(float v, float w) { return 1.0 - smoothstep(0.0, w, abs(v)); }

/** «SOBRAO» gigante, en una o varias filas centradas en el equipo. */
float word(vec2 p) {
	vec2 q = p - vec2(uSize.x * 0.5, uFocus.y) - uPointer * vec2(-14.0, 10.0);
	float pitch = uWordSize.y * 1.1;
	float row = floor(q.y / pitch + 0.5);
	if (abs(row) > uRows) return 0.0;
	q.y -= row * pitch;
	q = q / uWordSize + 0.5;
	if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) return 0.0;
	return texture2D(uWord, q).r;
}

void main() {
	vec2 p = gl_FragCoord.xy / uDpr;
	vec2 d = p - uFocus;
	float unit = min(uSize.x, uSize.y);
	vec3 color = uColor;
	float alpha = 1.0;

	if (uFog.z >= 0.0) {
		if (p.y > uFog.x) discard;
		alpha = mix(uFog.z, 1.0, clamp((uFog.x - p.y) / max(1.0, uFog.x - uFog.y), 0.0, 1.0));
	}

	if (uScene == 0) {
		// Todo a oscuras: solo la luz deja ver las letras.
		float near = glow(p, uFocus, unit * 0.62);
		float band = exp(-pow((p.x + d.y * 0.35 - uSweep) / (unit * 0.16), 2.0));
		float hand = glow(p, (uPointer * vec2(0.5, -0.5) + 0.5) * uSize, unit * 0.3);
		color += vec3(0.16, 0.09, 0.42) * near * 0.55 * uOn;
		color += word(p) * (vec3(0.27, 0.19, 0.78) * near * uOn + vec3(0.72, 0.58, 1.0) * band * 0.75 + vec3(0.2, 0.16, 0.5) * hand * uOn);
	} else if (uScene == 1) {
		// Mitad diseño, mitad código.
		float side = p.x - uSplit;
		if (abs(side) > uReveal * uSize.x) discard;
		if (side > 0.0) {
			color = vec3(0.043, 0.036, 0.16);
			color += vec3(0.12, 0.08, 0.42) * glow(p, vec2(uSize.x, uFocus.y), unit * 0.6);
		} else {
			vec2 cell = mod(p, 28.0) - 14.0;
			color += 0.13 * (1.0 - smoothstep(1.0, 2.0, length(cell))) * glow(p, uFocus, unit * 0.75);
			color += vec3(0.35, 0.05, 0.3) * glow(p, vec2(uSplit - unit * 0.35, uSize.y * 0.95), unit * 0.55);
		}
		color += vec3(1.0, 0.6, 0.85) * (exp(-abs(side) / 2.0) + exp(-abs(side) / 26.0) * 0.35) * uLine;
	} else if (uScene == 2) {
		float row = floor(p.y / uTickerSize.y);
		float way = mod(row, 2.0) * 2.0 - 1.0;
		float t = texture2D(uTicker, vec2((p.x + way * uTime * 26.0 + row * 190.0) / uTickerSize.x, fract(p.y / uTickerSize.y))).r;
		color += vec3(0.12, 0.11, 0.0) * glow(p, uFocus, unit * 0.7);
		color = mix(color, vec3(0.765, 0.745, 0.985), t * (0.35 + 0.65 * smoothstep(0.2, 0.75, p.x / uSize.x)));
		color = mix(color, vec3(1.0, 0.72, 0.86), 0.55 * glow(p, vec2(uSize.x, 0.0), unit * 0.65));
	} else if (uScene == 3) {
		vec2 g = p - uFocus - uPointer * vec2(-8.0, 6.0);
		vec2 fine = abs(mod(g + 22.0, 44.0) - 22.0);
		vec2 wide = abs(mod(g + 88.0, 176.0) - 88.0);
		float near = glow(p, uFocus, unit * 0.75);
		float wave = exp(-pow((length(d) - mod(uTime * 150.0, unit * 1.5)) / 60.0, 2.0));
		color += vec3(0.2, 0.13, 0.62) * near * 0.5;
		color += vec3(0.42, 0.36, 0.95) * line(min(fine.x, fine.y), 1.1) * (near * 0.28 + near * wave * 0.5);
		color += vec3(0.5, 0.42, 1.0) * line(min(wide.x, wide.y), 1.4) * near * 0.3;
	} else if (uScene == 4) {
		// Pantallas dentro de pantallas.
		vec2 q = abs(d) / vec2(0.62, 1.0);
		float r = log(max(max(q.x, q.y), 1.0)) * 2.4;
		float w = max(fwidth(r), 0.0001);
		float ring = line(fract(r - uTime * 0.22) - 0.5, w * 1.5) * step(2.0, length(d));
		color += vec3(0.62, 0.3, 1.0) * glow(p, uFocus, unit * 0.6) * 0.55;
		color += vec3(0.62, 0.52, 1.0) * ring * 0.22 * smoothstep(unit * 0.08, unit * 0.5, length(d));
		color += vec3(0.5, 0.05, 0.25) * glow(p, vec2(uSize.x, 0.0), unit * 0.6) * 0.7;
	} else {
		float a = atan(d.y, d.x) * 14.0 + uTime * 0.35;
		float w = 14.0 / max(length(d), 1.0);
		float ray = smoothstep(-w, w, sin(a));
		color = mix(color, vec3(1.0, 0.405, 0.555), ray * 0.75);
		color = mix(color, vec3(0.945, 0.2, 0.39), word(p) * 0.8);
		color += vec3(0.0, 0.32, 0.26) * glow(p, uFocus, unit * 0.42);
	}
	// Grano mínimo para que los degradados no hagan franjas.
	color += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 128.0;
	gl_FragColor = vec4(color, alpha);
}
`

const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
const smooth = (value: number) => {
	const t = clamp01(value)
	return t * t * (3 - 2 * t)
}

/** Color tal cual sale en CSS, sin conversiones. */
function cssColor(hex: string) {
	return new THREE.Vector3(...[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255))
}

function starShape() {
	const shape = new THREE.Shape()
	for (let i = 0; i < 10; i++) {
		const angle = Math.PI / 2 + 0.16 + (i * Math.PI) / 5
		const radius = i % 2 ? 0.42 : 1
		shape[i ? 'lineTo' : 'moveTo'](Math.cos(angle) * radius, Math.sin(angle) * radius)
	}
	return shape
}

const CODE = [
	'// cada pedido, sin vueltas',
	'export async function',
	'  confirmar(pedido) {',
	'',
	'  await reservar(pedido.items)',
	'  await avisar(pedido.cliente)',
	'',
	'  return {',
	"    estado: 'en camino',",
	'    boleta: emitir(pedido),',
	'  }',
	'}',
]
const CODE_LENGTH = CODE.join('\n').length

export interface BackdropState {
	progress: number
	time: number
	/** Encendido inicial, de 0 a 1. */
	on: number
	/** Avance de la luz que recorre las letras al entrar, de 0 a 1. */
	pass: number
	pointer: { x: number; y: number }
	/** Centro del equipo en píxeles. */
	focus: { x: number; y: number }
	/** Centro y alto de la «S» del equipo en píxeles. */
	emblem: { x: number; y: number; height: number }
	/** Pantalla del equipo en píxeles. */
	screen: { x: number; y: number; width: number; height: number }
	/** Altura a la que empieza el piso, o null si la escena no lo lleva. */
	floor: { y: number; strength: number } | null
	/** En vertical, altura del borde superior del texto. */
	textTop: number | null
}

export function createBackdrop(displayFont: string) {
	const disposables: Array<{ dispose: () => void }> = []
	const keep = <T extends { dispose: () => void }>(thing: T) => {
		disposables.push(thing)
		return thing
	}
	const canvasTexture = (width: number, height: number, willReadFrequently = false) => {
		const canvas = document.createElement('canvas')
		canvas.width = width
		canvas.height = height
		const texture = keep(new THREE.CanvasTexture(canvas))
		texture.anisotropy = 4
		return { canvas, texture, ctx: canvas.getContext('2d', { willReadFrequently })! }
	}

	// --- Texturas de letras
	const word = canvasTexture(2048, 640)
	word.ctx.font = `900 800px ${displayFont}`
	const wordBox = word.ctx.measureText('SOBRAO')
	const wordHeight = wordBox.actualBoundingBoxAscent + wordBox.actualBoundingBoxDescent
	word.ctx.fillStyle = '#fff'
	word.ctx.setTransform(2028 / wordBox.width, 0, 0, 620 / wordHeight, 10, 10 + (wordBox.actualBoundingBoxAscent * 620) / wordHeight)
	word.ctx.fillText('SOBRAO', 0, 0)
	const wordAspect = wordBox.width / wordHeight

	const ticker = canvasTexture(2048, 256)
	ticker.ctx.font = `900 250px ${displayFont}`
	ticker.ctx.fillStyle = '#fff'
	const phrase = 'SIN VUELTAS ★ '
	const phraseWidth = ticker.ctx.measureText(phrase).width
	const repeats = Math.max(1, Math.round(2048 / phraseWidth))
	ticker.ctx.setTransform(2048 / (phraseWidth * repeats), 0, 0, 1, 0, 0)
	for (let i = 0; i < repeats; i++) ticker.ctx.fillText(phrase, i * phraseWidth, 215)
	ticker.texture.wrapS = THREE.RepeatWrapping

	// --- Fondos
	const shared = {
		uTime: { value: 0 },
		uDpr: { value: 1 },
		uOn: { value: 1 },
		uSweep: { value: -9999 },
		uSplit: { value: 0 },
		uReveal: { value: 1 },
		uLine: { value: 0 },
		uRows: { value: 0 },
		uSize: { value: new THREE.Vector2(1, 1) },
		uFocus: { value: new THREE.Vector2() },
		uPointer: { value: new THREE.Vector2() },
		uWordSize: { value: new THREE.Vector2(1, 1) },
		uTickerSize: { value: new THREE.Vector2(1, 1) },
		uWord: { value: word.texture },
		uTicker: { value: ticker.texture },
	}
	const sceneMaterial = (index: number) =>
		keep(
			new THREE.ShaderMaterial({
				vertexShader: VERTEX,
				fragmentShader: FRAGMENT,
				uniforms: { ...shared, uScene: { value: index }, uColor: { value: cssColor(STORY[index].background) }, uFog: { value: new THREE.Vector3(0, 0, -1) } },
				depthTest: false,
				depthWrite: false,
				// Todo va en la misma cola para que mande renderOrder.
				transparent: true,
			})
		)
	const materials = STORY.map((_, i) => sceneMaterial(i))
	const flat = (color: string) => keep(new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: true, depthTest: false, depthWrite: false }))
	const rimMaterials = [flat('#a24bff'), flat('#ff4f79'), flat('#ffffff')]

	const camera = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1)
	const back = new THREE.Scene()
	const front = new THREE.Scene()
	const quadGeometry = keep(new THREE.PlaneGeometry(1, 1))
	const starGeometry = keep(new THREE.ShapeGeometry(starShape()))
	const letterGeometry = keep(new THREE.ShapeGeometry(new THREE.Shape(S_OUTLINE.map(([x, y]) => new THREE.Vector2(x, y)))))

	const mesh = (parent: THREE.Scene, geometry: THREE.BufferGeometry, material: THREE.Material, order: number) => {
		const made = new THREE.Mesh(geometry, material)
		made.renderOrder = order
		made.frustumCulled = false
		parent.add(made)
		return made
	}
	const base = mesh(back, quadGeometry, materials[0], 0)
	const halves = mesh(back, quadGeometry, materials[1], 1)
	const star = [mesh(back, starGeometry, rimMaterials[0], 5), mesh(back, starGeometry, rimMaterials[2], 6), mesh(back, starGeometry, materials[2], 7)]
	const letter = [mesh(front, letterGeometry, rimMaterials[1], 1), mesh(front, letterGeometry, rimMaterials[2], 2), mesh(front, letterGeometry, materials[3], 3)]
	const portalRim = mesh(front, quadGeometry, rimMaterials[0], 4)
	const portalMaterial = sceneMaterial(4)
	portalMaterial.stencilWrite = true
	portalMaterial.stencilRef = 1
	portalMaterial.stencilZPass = THREE.ReplaceStencilOp
	const portal = mesh(front, quadGeometry, portalMaterial, 5)

	// --- Neblina: hace de piso brillante y difumina la tienda sobre el texto en celular.
	const fogScene = new THREE.Scene()
	const fogMaterials = [sceneMaterial(0), sceneMaterial(5), sceneMaterial(4)]
	fogMaterials[2].stencilWrite = true
	fogMaterials[2].stencilRef = 1
	fogMaterials[2].stencilFunc = THREE.EqualStencilFunc
	const fog = mesh(fogScene, quadGeometry, fogMaterials[0], 0)

	// --- Paneles de «Dos socios»
	const panel = (width: number, height: number, live = false) => {
		const made = canvasTexture(width, height, live)
		made.texture.colorSpace = THREE.SRGBColorSpace
		const material = keep(new THREE.MeshBasicMaterial({ map: made.texture, transparent: true, toneMapped: false, depthTest: false, depthWrite: false }))
		return { ...made, material, mesh: mesh(back, quadGeometry, material, 2) }
	}
	const design = panel(1024, 1280)
	{
		const { ctx } = design
		ctx.strokeStyle = 'rgba(222,220,255,0.55)'
		ctx.lineWidth = 3
		ctx.setLineDash([14, 12])
		for (const y of [190, 700]) {
			ctx.beginPath()
			ctx.moveTo(20, y)
			ctx.lineTo(1004, y)
			ctx.stroke()
		}
		ctx.setLineDash([])
		ctx.fillStyle = '#ffffff'
		ctx.font = `900 720px ${displayFont}`
		ctx.fillText('Aa', 60, 700)
		;['#ff4f79', '#dedcff', '#a24bff', '#0e0c33'].forEach((color, i) => {
			ctx.fillStyle = color
			ctx.beginPath()
			ctx.arc(150 + i * 190, 880, 82, 0, Math.PI * 2)
			ctx.fill()
		})
		// La «S» como la dibuja quien diseña: contorno y puntos de control.
		ctx.strokeStyle = '#ffffff'
		ctx.fillStyle = '#ff4f79'
		ctx.lineWidth = 5
		const at = ([x, y]: [number, number]): [number, number] => [810 + x * 330, 330 - y * 330]
		ctx.beginPath()
		S_OUTLINE.forEach((point, i) => ctx[i ? 'lineTo' : 'moveTo'](...at(point)))
		ctx.closePath()
		ctx.stroke()
		S_OUTLINE.filter((_, i) => i % 4 === 0).forEach((point) => {
			const [x, y] = at(point)
			ctx.fillRect(x - 9, y - 9, 18, 18)
		})
		design.texture.needsUpdate = true
	}
	// Se vuelve a dibujar mientras se escribe: tamaño justo y sin versiones reducidas.
	const code = panel(640, 800, true)
	code.texture.generateMipmaps = false
	code.texture.minFilter = THREE.LinearFilter
	let typed = -1
	const typeCode = (count: number) => {
		if (count === typed) return
		typed = count
		const { ctx } = code
		ctx.setTransform(0.625, 0, 0, 0.625, 0, 0)
		ctx.clearRect(0, 0, 1024, 1280)
		ctx.font = '700 50px ui-monospace, Consolas, Menlo, monospace'
		let left = count
		CODE.forEach((text, i) => {
			const visible = text.slice(0, Math.max(0, left))
			const y = 90 + i * 98
			ctx.fillStyle = text.startsWith('//') ? '#8f84ee' : /'|return/.test(text) ? '#ff7f9f' : '#dedcff'
			ctx.fillText(visible, 24, y)
			if (left >= 0 && left <= text.length) {
				ctx.fillStyle = '#ff4f79'
				ctx.fillRect(24 + ctx.measureText(visible).width + 6, y - 44, 26, 56)
			}
			left -= text.length + 1
		})
		code.texture.needsUpdate = true
	}
	let typing = 0

	let width = 1
	let height = 1
	let tall = false

	const place = (target: THREE.Object3D, x: number, y: number, scaleX: number, scaleY = scaleX) => {
		target.position.set(x, y, 0)
		target.scale.set(scaleX, scaleY, 1)
	}
	/** Figura que crece desde un punto hasta tapar la pantalla, con dos filos de color por delante. */
	const grow = (shapes: THREE.Mesh[], amount: number, x: number, y: number, from: number, inner: number) => {
		const active = amount > 0
		shapes.forEach((shape, i) => {
			shape.visible = active
			if (!active) return
			const far = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) / inner
			const lead = clamp01(amount + (amount < 1 ? [0.14, 0.05, 0][i] * Math.min(1, amount * 5) : 0))
			place(shape, x, y, from + (far * 1.04 - from) * lead ** 2.6)
		})
	}

	return {
		camera,
		back,
		front,
		fogScene,
		resize: (nextWidth: number, nextHeight: number, dpr: number, isTall: boolean) => {
			width = nextWidth
			height = nextHeight
			tall = isTall
			camera.right = width
			camera.top = height
			camera.updateProjectionMatrix()
			shared.uDpr.value = dpr
			shared.uSize.value.set(width, height)
			const wordWidth = width * (tall ? 0.84 : 0.97)
			shared.uWordSize.value.set(wordWidth, wordWidth / wordAspect)
			shared.uRows.value = tall ? 1 : 0
			const row = height / (tall ? 7 : 4)
			shared.uTickerSize.value.set(row * 8, row)
			for (const full of [base, halves, fog]) place(full, width / 2, height / 2, width, height)
		},
		/** Coloca todo para este avance. Devuelve qué partes hay que dibujar. */
		update: ({ progress: p, time, on, pass, pointer, focus, emblem, screen, floor, textTop }: BackdropState, dt: number) => {
			shared.uTime.value = time
			shared.uOn.value = on
			shared.uSweep.value = -width * 0.2 + pass * width * 1.5
			shared.uFocus.value.set(focus.x, focus.y)
			shared.uPointer.value.set(pointer.x, pointer.y)

			base.material = materials[p < 0.98 ? 0 : p < 1.9 ? 1 : p < 2.5 ? 2 : p < 4.96 ? 3 : 5]

			// 1 → 2: una línea de luz parte la pantalla en dos.
			halves.visible = p > 0.05 && p < 0.98
			shared.uSplit.value = focus.x
			shared.uReveal.value = p < 0.98 ? smooth((p - 0.3) / 0.6) + 0.002 * clamp01(p * 10) : 1
			shared.uLine.value = smooth(p / 0.3) * (1 - 0.55 * smooth((p - 0.7) / 0.3))
			const open = smooth((p - 0.4) / 0.55)
			design.mesh.visible = code.mesh.visible = open > 0 && p < 1.9
			if (design.mesh.visible) {
				const w = tall ? width * 0.42 : Math.min(width * 0.27, height * 0.52)
				const x = tall ? width * 0.25 : w * 0.86
				const y = focus.y + (tall ? 0 : height * 0.02)
				place(design.mesh, focus.x - x - (1 - open) * 90 - pointer.x * 10, y - pointer.y * -8, w, w * 1.25)
				const codeWidth = tall ? w : w * 0.82
				const codeX = tall ? focus.x + x : width - codeWidth / 2 + 24
				place(code.mesh, codeX + (1 - open) * 90 - pointer.x * 10, y - pointer.y * -8, codeWidth, codeWidth * 1.25)
				design.material.opacity = code.material.opacity = open
				typing = Math.min(CODE_LENGTH, typing + dt * 62)
				typeCode(typing < CODE_LENGTH ? Math.floor(typing / 4) * 4 : CODE_LENGTH)
			} else typing = 0

			// 2 → 3 con la estrella; 5 → 6 la misma estrella estalla en rosado.
			const burst = p > 4
			star[2].material = materials[burst ? 5 : 2]
			star[0].material = rimMaterials[burst ? 0 : 1]
			grow(star, p > 1 && p < 1.9 ? smooth((p - 1.2) / 0.62) : burst && p < 4.96 ? clamp01((p - 4.72) / 0.23) : 0, focus.x, focus.y, 0, 0.41)

			// 3 → 4: la cámara atraviesa la «S».
			grow(letter, p > 2.12 && p < 2.5 ? clamp01((p - 2.12) / 0.34) : 0, emblem.x, emblem.y, emblem.height, 0.115)

			// 4 → 5 → 6: se entra a la pantalla del equipo y se vuelve a salir.
			const enter = p > 3.5 && p < 4.5 ? smooth((p - 3.55) / 0.33) * (1 - smooth((p - 4.08) / 0.34)) : 0
			portal.visible = enter > 0
			portalRim.visible = enter > 0 && enter < 1
			if (portal.visible) {
				const k = enter ** 1.6
				const mixed = (from: number, to: number) => from + (to - from) * k
				const [x, y, w, h] = [mixed(screen.x, width / 2), mixed(screen.y, height / 2), mixed(screen.width, width), mixed(screen.height, height)]
				place(portal, x, y, w, h)
				place(portalRim, x, y, w + 10, h + 10)
			}

			// Piso o difuminado del texto.
			const showFog = portal.visible ? textTop !== null : floor !== null
			if (showFog) {
				const material = fogMaterials[portal.visible ? 2 : p < 1 ? 0 : 1]
				fog.material = material
				const { value } = material.uniforms.uFog as { value: THREE.Vector3 }
				if (portal.visible) value.set(textTop! + 90, textTop!, 0)
				else value.set(floor!.y, floor!.y - height * 0.16, 1 - 0.42 * floor!.strength)
			}
			return { portal: enter, fog: showFog, letter: letter[2].visible }
		},
		dispose: () => disposables.forEach((thing) => thing.dispose()),
	}
}
