import assert from 'node:assert/strict'
import { test } from 'node:test'

import { parseReview, publicName, titleForSpent } from '../utils/reviews.ts'

test('título: cambia justo al llegar a cada monto', () => {
	const cases: Array<[number, string]> = [[0, 'cliente'], [174.99, 'cliente'], [175, 'fan'], [262.49, 'fan'], [262.5, 'pro'], [350, 'leyenda'], [9999, 'leyenda']]
	for (const [spent, id] of cases) assert.equal(titleForSpent(spent).id, id, String(spent))
})

test('nombre público: solo la inicial del apellido y nunca un correo', () => {
	assert.equal(publicName('Angel Sifuentes Rojas'), 'Angel S.')
	assert.equal(publicName('aadrian'), 'Aadrian')
	assert.equal(publicName('persona@correo.com'), 'Cliente')
	assert.equal(publicName('  '), 'Cliente')
	assert.equal(publicName(null), 'Cliente')
})

test('reseña: exige estrellas; el comentario es opcional', () => {
	assert.deepEqual(parseReview('5', '   '), { rating: 5, comment: null })
	assert.deepEqual(parseReview('4', ' Buen sabor\r\n\r\n\r\n\r\nLlegó rápido '), { rating: 4, comment: 'Buen sabor\n\nLlegó rápido' })
	for (const bad of ['', '0', '6', '4.5', 'x', null]) assert.ok('error' in parseReview(bad, 'hola'))
	assert.ok('error' in parseReview('5', 'a'.repeat(601)))
})
