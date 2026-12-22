import assert from 'node:assert/strict'
import { test } from 'node:test'

import { pageMetric, parseMetric, visitSource } from '../utils/metrics.ts'

test('origen de la visita', () => {
	assert.equal(visitSource('', 'sobraostore.com'), 'directo')
	assert.equal(visitSource('https://www.google.com.pe/', 'sobraostore.com'), 'google')
	assert.equal(visitSource('https://l.instagram.com/?u=x', 'sobraostore.com'), 'instagram')
	assert.equal(visitSource('https://notinstagram.com/', 'sobraostore.com'), 'otros')
	assert.equal(visitSource('https://sobraostore.com/tienda', 'sobraostore.com'), null)
})

test('páginas que se cuentan', () => {
	assert.deepEqual(pageMetric('/producto/pulse-x-25k'), { event: 'product', key: 'pulse-x-25k' })
	assert.deepEqual(pageMetric('/checkout'), { event: 'checkout', key: '' })
	assert.equal(pageMetric('/mis-compras'), null)
})

test('rechaza eventos inventados', () => {
	for (const bad of [null, {}, { event: 'visit', key: 'x' }, { event: 'cart', key: 'x' }, { event: 'product', key: '../x' }, { event: 'otro', key: '' }]) {
		assert.equal(parseMetric(bad), null)
	}
	assert.deepEqual(parseMetric({ event: 'visit', key: 'tiktok' }), { event: 'visit', key: 'tiktok' })
})
