import assert from 'node:assert/strict'
import test from 'node:test'

import { clip, describe, isPlaceholder, pageMetadata, shareImage } from '../utils/seo.ts'

test('una descripción vacía o demasiado corta usa la de respaldo', () => {
	assert.equal(describe('XD', 'Vape original con envío a todo el Perú.'), 'Vape original con envío a todo el Perú.')
	assert.equal(describe(null, 'Respaldo'), 'Respaldo')
	const real = 'Vape desechable con pantalla y veinticinco mil caladas.'
	assert.equal(describe(real, 'Respaldo'), real)
})

test('los textos largos se cortan sin partir palabras', () => {
	const result = clip('palabra '.repeat(60))
	assert.ok(result.length <= 160)
	assert.match(result, /palabra…$/)
})

test('cada página se declara a sí misma como original', () => {
	const meta = pageMetadata({ title: 'Tienda', description: 'd', path: '/tienda' })
	assert.deepEqual(meta.title, { absolute: 'Tienda | Sobrao Vape Store' })
	assert.equal(meta.alternates?.canonical, '/tienda')
	assert.equal(meta.openGraph?.url, '/tienda')
})

test('la foto compartida se reduce y admite espacios en el nombre', () => {
	assert.equal(
		shareImage('https://x.co/A B.png'),
		`/_next/image?url=${encodeURIComponent('https://x.co/A%20B.png')}&w=1080&q=75`
	)
	assert.equal(shareImage('/local.png'), null)
	assert.equal(shareImage(null), null)
})

test('detecta los textos de relleno', () => {
	assert.equal(isPlaceholder('Hola', 'Lorem ipsum dolor'), true)
	assert.equal(isPlaceholder('Cómo cuidar tu vape'), false)
})
