import assert from 'node:assert/strict'
import test from 'node:test'

import { petMessage } from '../app/components/sobradin/messages.ts'
import { besideTarget } from '../app/components/sobradin/place.ts'

const PET = { width: 64, height: 77 }
const PHONE = { width: 390, height: 844 }
const CHAT = { left: 12, top: 552, right: 378, bottom: 832 }

test('sobradín: se para al lado de una tarjeta y debajo de un botón del menú', () => {
	assert.equal(besideTarget({ left: 20, top: 263, right: 189, bottom: 539 }, PET, PHONE, CHAT, false)?.side, 'izquierda')
	const search = besideTarget({ left: 246, top: 48, right: 286, bottom: 88 }, PET, PHONE, CHAT, false)
	assert.equal(search?.side, 'arriba')
	assert.ok(search!.bottom - PET.height >= 88)
})

test('sobradín: nunca se pone encima del chat ni fuera de la pantalla', () => {
	for (let top = 0; top < 800; top += 40)
		for (const [left, right] of [[8, 382], [8, 190], [200, 382], [330, 380]]) {
			const place = besideTarget({ left, right, top, bottom: top + 120 }, PET, PHONE, CHAT, false)
			if (!place) continue
			assert.ok(place.left >= 0 && place.left + PET.width <= PHONE.width)
			assert.ok(place.bottom <= CHAT.top || place.bottom - PET.height >= CHAT.bottom || place.left >= CHAT.right || place.left + PET.width <= CHAT.left)
		}
})

test('sobradín: habla según la página', () => {
	assert.equal(petMessage('/', 0), '¿Te ayudo?')
	assert.equal(petMessage('/producto/somax-80k', 0), '¿Te explico cómo comprar?')
	assert.notEqual(petMessage('/tienda', 0), petMessage('/tienda', 1))
})
