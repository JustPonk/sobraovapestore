import assert from 'node:assert/strict'
import test from 'node:test'

import { checkoutErrors, nextOrderNumber, normalizePhone, orderPrefix, paymentStage } from '../utils/checkout.ts'

const DATA = { email: 'a@b.pe', phone: '987654321', full_name: 'Ana', department: 'Lima', province: 'Lima', district: 'Lince', line1: 'Calle 1', reference: '' }

test('compra: el celular se acepta como la gente lo escribe', () => {
	for (const phone of ['987654321', '987 654 321', '+51 987-654-321', '51987654321']) assert.equal(normalizePhone(phone), '987654321')
	for (const phone of ['12', '', '887654321', '9876543210', null]) assert.equal(normalizePhone(phone), null)
})

test('compra: dice exactamente qué falta', () => {
	assert.deepEqual(checkoutErrors(DATA, null), {})
	assert.deepEqual(Object.keys(checkoutErrors({ ...DATA, phone: '12', district: ' ' }, { terms: true, privacy: false })), ['phone', 'district', 'privacy'])
})

test('compra: el pago solo se da por confirmado cuando el equipo lo aprueba', () => {
	assert.equal(paymentStage('pending', false), 'por-pagar')
	assert.equal(paymentStage('pending', true), 'en-revision')
	assert.equal(paymentStage('paid', true), 'confirmado')
	assert.equal(paymentStage('cancelled', true), 'cancelado')
})

test('compra: el número de pedido lleva el día de Perú, también de noche', () => {
	assert.equal(orderPrefix(new Date('2026-12-26T02:18:00Z')), 'SV-20261225-')
	assert.equal(orderPrefix(new Date('2026-12-26T04:59:59Z')), 'SV-20261225-')
	assert.equal(orderPrefix(new Date('2026-12-26T05:00:00Z')), 'SV-20261226-')
	assert.equal(nextOrderNumber('SV-20261225-', 'SV-20261225-00002'), 'SV-20261225-00003')
	assert.equal(nextOrderNumber('SV-20261227-', null), 'SV-20261227-00001')
})
