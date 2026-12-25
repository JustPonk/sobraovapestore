import assert from 'node:assert/strict'
import test from 'node:test'

import { descriptionBlocks, productFacts, splitFlavor } from '../utils/productFacts.ts'
import { freeShipping, FREE_SHIPPING_NOTE, hasFreeShippingNote } from '../utils/shipping.ts'

test('envío gratis: desde S/ 250 exactos', () => {
	assert.deepEqual(freeShipping(250), { free: true, missing: 0, percent: 100 })
	assert.equal(freeShipping(249.99).free, false)
	assert.equal(freeShipping(249.99).missing, 0.01)
	assert.equal(freeShipping(84.9 * 3).free, true)
	assert.equal(freeShipping(249.99999999).free, true)
	assert.equal(freeShipping(0).percent, 0)
})

test('envío gratis: reconoce la nota del pedido y no la que escribe el cliente', () => {
	assert.equal(hasFreeShippingNote(FREE_SHIPPING_NOTE), true)
	assert.equal(hasFreeShippingNote(`${FREE_SHIPPING_NOTE} Tocar el timbre`), true)
	assert.equal(hasFreeShippingNote('[Cupón ENVIO-1A2B: envío gratis]'), true)
	assert.equal(hasFreeShippingNote('quiero envío gratis'), false)
	assert.equal(hasFreeShippingNote(null), false)
})

test('producto: lee los datos clave de la descripción', () => {
	const text = 'Vape de hasta 25,000 caladas.\n\n• 18 ml de líquido con 5% de nicotina\n• Batería de 820 mAh'
	assert.deepEqual(productFacts(text).map((f) => f.value), ['Hasta 25,000', '18 ml', '5%', '820 mAh'])
	assert.deepEqual(productFacts('XD'), [])
	assert.deepEqual(productFacts(null), [])
})

test('producto: separa párrafos, lista y avisos', () => {
	const blocks = descriptionBlocks('Hola\n\n• uno\n• dos\n\nImportante: ojo')
	assert.deepEqual(blocks, [
		{ type: 'text', text: 'Hola' },
		{ type: 'list', items: ['uno', 'dos'] },
		{ type: 'note', text: 'Importante: ojo' },
	])
})

test('producto: separa el sabor de su traducción', () => {
	assert.deepEqual(splitFlavor('Banana Ice (Platano Granizado)'), { name: 'Banana Ice', detail: 'Platano Granizado' })
	assert.deepEqual(splitFlavor('Blue Berry (Arandano'), { name: 'Blue Berry', detail: 'Arandano' })
	assert.deepEqual(splitFlavor('Pina Colada Ice'), { name: 'Pina Colada Ice', detail: null })
})
