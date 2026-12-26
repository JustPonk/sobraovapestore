/**
 * La cara de Sobradín, dibujada con las medidas del dibujo original (600 px de
 * ancho de cabeza, centro en x = 600). El modelo la lleva pegada a la cabeza.
 */
export const FACE = { left: 300, right: 900, top: 305, bottom: 665 }
const INK = '#2b1f97'

export interface Expression {
	/** 1 = ojos abiertos, 0 = cerrados. */
	open: number
	/** Hacia dónde mira, de -1 a 1. */
	lookX: number
	lookY: number
	/** 0 = boca cerrada, 1 = hablando. */
	talk: number
}

function eye(ctx: CanvasRenderingContext2D, { open, lookX, lookY }: Expression, side: 1 | -1) {
	ctx.save()
	// Se dibuja el izquierdo; el derecho es su espejo.
	if (side === 1) {
		ctx.translate(1200, 0)
		ctx.scale(-1, 1)
	}
	if (open < 0.15) {
		ctx.beginPath()
		ctx.moveTo(376, 556)
		ctx.quadraticCurveTo(460, 578, 536, 528)
		ctx.stroke()
		ctx.restore()
		return
	}
	ctx.translate(456, 545)
	ctx.scale(1, open)
	ctx.translate(-456, -545)
	const shape = new Path2D()
	shape.moveTo(385, 508)
	shape.lineTo(520, 489)
	shape.quadraticCurveTo(546, 487, 545, 512)
	shape.lineTo(541, 528)
	shape.quadraticCurveTo(538, 542, 520, 546)
	shape.quadraticCurveTo(470, 556, 434, 580)
	shape.quadraticCurveTo(390, 594, 377, 566)
	shape.lineTo(367, 535)
	shape.quadraticCurveTo(364, 512, 385, 508)
	shape.closePath()
	ctx.fillStyle = '#ffffff'
	ctx.fill(shape)
	ctx.save()
	ctx.clip(shape)
	// Pupila de estrella, como la del logo.
	ctx.translate(462 + (side === 1 ? -lookX : lookX) * 20, 541 + lookY * 10)
	ctx.rotate(-0.36)
	ctx.scale(1.35, 0.72)
	ctx.beginPath()
	const reach = [70, 44, 66, 50, 46]
	for (let i = 0; i < 5; i++) {
		const tip = (i * Math.PI * 2) / 5
		const dip = tip + Math.PI / 5
		if (i === 0) ctx.moveTo(Math.cos(tip) * reach[0], Math.sin(tip) * reach[0])
		else ctx.quadraticCurveTo(Math.cos(tip - 0.22) * reach[i] * 0.8, Math.sin(tip - 0.22) * reach[i] * 0.8, Math.cos(tip) * reach[i], Math.sin(tip) * reach[i])
		ctx.quadraticCurveTo(Math.cos(tip + 0.22) * reach[i] * 0.8, Math.sin(tip + 0.22) * reach[i] * 0.8, Math.cos(dip) * 23, Math.sin(dip) * 23)
	}
	ctx.closePath()
	ctx.fillStyle = INK
	ctx.fill()
	ctx.restore()
	ctx.stroke(shape)
	ctx.restore()
}

export function drawFace(ctx: CanvasRenderingContext2D, expression: Expression) {
	const { width, height } = ctx.canvas
	ctx.setTransform(1, 0, 0, 1, 0, 0)
	ctx.clearRect(0, 0, width, height)
	ctx.setTransform(width / (FACE.right - FACE.left), 0, 0, height / (FACE.bottom - FACE.top), 0, 0)
	ctx.translate(-FACE.left, -FACE.top)
	ctx.lineWidth = 10
	ctx.lineCap = ctx.lineJoin = 'round'
	ctx.strokeStyle = INK

	for (const x of [392, 808]) {
		const blush = ctx.createRadialGradient(x, 592, 4, x, 592, 74)
		blush.addColorStop(0, 'rgba(43,31,151,0.26)')
		blush.addColorStop(1, 'rgba(43,31,151,0)')
		ctx.fillStyle = blush
		ctx.fillRect(x - 76, 516, 152, 152)
	}
	eye(ctx, expression, -1)
	eye(ctx, expression, 1)

	// Marca de la frente.
	ctx.lineWidth = 7
	ctx.beginPath()
	ctx.moveTo(526, 430)
	ctx.quadraticCurveTo(592, 364, 660, 425)
	ctx.quadraticCurveTo(630, 436, 592, 424)
	ctx.quadraticCurveTo(556, 432, 526, 430)
	ctx.closePath()
	ctx.fillStyle = '#ffffff'
	ctx.fill()
	ctx.stroke()
	ctx.save()
	ctx.clip()
	ctx.fillStyle = INK
	ctx.beginPath()
	ctx.ellipse(593, 400, 38, 34, 0, 0, Math.PI * 2)
	ctx.fill()
	ctx.restore()

	ctx.lineWidth = 9
	if (expression.talk > 0.1) {
		ctx.beginPath()
		ctx.ellipse(600, 609, 27, 6 + expression.talk * 17, 0, 0, Math.PI * 2)
		ctx.fillStyle = INK
		ctx.fill()
	}
	ctx.beginPath()
	ctx.moveTo(537, 591)
	ctx.bezierCurveTo(521, 594, 530, 613, 548, 608)
	ctx.quadraticCurveTo(600, 592, 652, 608)
	ctx.bezierCurveTo(670, 613, 679, 594, 663, 591)
	ctx.stroke()
}
