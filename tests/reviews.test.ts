import assert from 'node:assert/strict'
import { test } from 'node:test'

import { parseReview, publicName } from '../utils/reviews.ts'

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
