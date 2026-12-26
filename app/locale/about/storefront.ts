import * as THREE from 'three'

/** Lo que se ve al entrar en la pantalla del equipo: los productos de la tienda. */

export interface StoryProduct {
	name: string
	/** Foto del sabor. */
	image: string
	/** De la marca que va al frente. */
	featured: boolean
}

const CARD = { width: 1, height: 1.32, gap: 0.14 }
const STEP = CARD.height + CARD.gap
/** Tarjetas mínimas por columna para que nunca se vea un hueco. */
const MIN_ROWS = 5
/** Alto visible, en unidades de tarjeta. */
const VIEW = 3.7
const FOV = 34
/** Dos columnas al frente para la marca destacada y una detrás para las demás. */
const COLUMNS = [
	{ x: -1.22, z: 0.35, featured: true },
	{ x: 0, z: 0.45, featured: true },
	{ x: 1.2, z: -0.35, featured: false },
]
/** Segundos que dura el giro de entrada. */
const SPIN = 3.2

/** Junta los del mismo producto, primero el que tiene más sabores. */
function grouped(items: number[], products: StoryProduct[]) {
	const groups = new Map<string, number[]>()
	for (const item of items) groups.set(products[item].name, [...(groups.get(products[item].name) ?? []), item])
	return [...groups.values()].sort((a, b) => b.length - a.length).flat()
}

/**
 * Reparte los sabores entre varias columnas y los ordena para que no salga el mismo
 * producto dos veces seguidas: llena primero los lugares pares y después los impares.
 */
export function arrangeColumns(products: StoryProduct[], featured: boolean, count: number) {
	const items = grouped(products.flatMap((product, i) => (product.featured === featured ? [i] : [])), products)
	return Array.from({ length: count }, (_, c) => {
		const own = grouped(items.filter((_, i) => i % count === c), products)
		const half = Math.ceil(own.length / 2)
		return own.map((_, place) => own[place % 2 ? half + (place - 1) / 2 : place / 2])
	})
}

export function createStorefront(products: StoryProduct[], textFont: string, upload: (texture: THREE.Texture) => void) {
	const disposables: Array<{ dispose: () => void }> = []
	const scene = new THREE.Scene()
	const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60)
	const wall = new THREE.Group()
	scene.add(wall)
	const geometry = new THREE.PlaneGeometry(CARD.width, CARD.height)
	disposables.push(geometry)
	let disposed = false

	const draw = (ctx: CanvasRenderingContext2D, { name }: StoryProduct, image?: HTMLImageElement) => {
		const [w, h] = [ctx.canvas.width, ctx.canvas.height]
		const box = (color: string, x: number, y: number, width: number, height: number, radius: number) => {
			ctx.fillStyle = color
			ctx.beginPath()
			ctx.roundRect(x, y, width, height, radius)
			ctx.fill()
		}
		ctx.clearRect(0, 0, w, h)
		box('#ffffff', 4, 4, w - 8, h - 8, 44)
		box('#ecebff', 28, 28, w - 56, 536, 30)
		if (image) {
			const scale = Math.min((w - 60) / image.naturalWidth, 524 / image.naturalHeight)
			const [iw, ih] = [image.naturalWidth * scale, image.naturalHeight * scale]
			ctx.drawImage(image, (w - iw) / 2, 296 - ih / 2, iw, ih)
		}
		// En una línea, más chico si no entra.
		let size = 50
		do ctx.font = `700 ${size}px ${textFont}`
		while (ctx.measureText(name).width > w - 72 && --size > 24)
		ctx.fillStyle = '#0e0c33'
		ctx.fillText(name, 36, 632)
	}

	const materials = products.map((item) => {
		const canvas = document.createElement('canvas')
		canvas.width = 512
		canvas.height = 676
		const ctx = canvas.getContext('2d')!
		draw(ctx, item)
		const texture = new THREE.CanvasTexture(canvas)
		texture.colorSpace = THREE.SRGBColorSpace
		texture.anisotropy = 4
		const material = new THREE.MeshBasicMaterial({
			map: texture,
			transparent: true,
			toneMapped: false,
			// Solo se dibuja dentro de la pantalla por la que se entra.
			stencilWrite: true,
			stencilRef: 1,
			stencilFunc: THREE.EqualStencilFunc,
		})
		disposables.push(texture, material)
		const picture = new Image()
		picture.onload = () => {
			if (disposed) return
			draw(ctx, item, picture)
			texture.needsUpdate = true
			// Se prepara al llegar, no de golpe al entrar en la escena.
			upload(texture)
		}
		// Por el optimizador de Next: pesa poco y sale del mismo dominio.
		picture.src = `/_next/image?url=${encodeURIComponent(item.image)}&w=384&q=75`
		return material
	})

	const columns = COLUMNS.map((column) => {
		const same = COLUMNS.filter(({ featured }) => featured === column.featured)
		const own = arrangeColumns(products, column.featured, same.length)[same.indexOf(column)].map((i) => materials[i])
		// Si no hay productos de ese lado, la columna muestra lo que haya.
		const list = own.length ? own : materials
		const rows = list.length ? Math.ceil(MIN_ROWS / list.length) * list.length : 0
		const cards = Array.from({ length: rows }, (_, i) => {
			const card = new THREE.Mesh(geometry, list[i % list.length])
			wall.add(card)
			return card
		})
		return { ...column, cards, span: rows * STEP }
	})
	let inside = 0

	return {
		scene,
		camera,
		resize: (width: number, height: number, focusX: number, centerY: number, tall: boolean) => {
			camera.aspect = width / height
			// En vertical las tarjetas se achican para que entren tres columnas.
			const view = tall ? (3.05 * height) / width : VIEW
			camera.position.z = view / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))
			camera.setViewOffset(width, height, width / 2 - focusX, height / 2 - centerY, width, height)
		},
		update: (time: number, dt: number, enter: number, pointer: { x: number; y: number }, tall: boolean) => {
			wall.rotation.set(-pointer.y * 0.05, (tall ? 0 : -0.2) + pointer.x * 0.08, tall ? 0 : 0.03)
			// Al entrar cada columna da una vuelta completa y frena: pasan todos los sabores.
			inside = enter > 0.02 ? inside + dt : 0
			const spin = 1 - (1 - Math.min(1, inside / SPIN)) ** 4
			columns.forEach(({ x, z, cards, span }, c) => {
				const way = c % 2 ? -1 : 1
				const drift = way * (time * 0.13 + spin * span) + c * 0.45
				cards.forEach((card, i) => {
					const y = ((((i * STEP + drift) % span) + span) % span) - span / 2
					const arrive = THREE.MathUtils.clamp(enter * 2 - c * 0.3, 0, 1)
					const far = (1 - arrive) ** 3
					card.position.set(x * (1 + far * 0.5), y, z - far * 14)
					card.rotation.y = -(c - 1) * 0.12 + far * 1.2
				})
			})
		},
		dispose: () => {
			disposed = true
			disposables.forEach((thing) => thing.dispose())
		},
	}
}
