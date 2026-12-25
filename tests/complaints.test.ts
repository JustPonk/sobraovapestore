import assert from 'node:assert/strict'
import test from 'node:test'

import { complaintCode, parseComplaint } from '../utils/complaints.ts'

const VALID = {
	kind: 'reclamo', full_name: 'Ana Prueba', document_type: 'DNI', document_number: '1234 5678', address: 'Av. Ejemplo 123, Lima',
	phone: '+51 999 999 999', email: ' Ana@Ejemplo.com ', guardian_name: '', item_type: 'producto', item_description: 'Pod de prueba',
	order_number: '', amount: 'S/ 32,90', detail: 'El producto llegó dañado.', request: 'Un cambio.',
}
const form = (changes: Record<string, string> = {}) => {
	const data = new FormData()
	for (const [key, value] of Object.entries({ ...VALID, ...changes })) data.set(key, value)
	return data
}

test('una hoja completa se acepta y se normaliza', () => {
	const result = parseComplaint(form())
	assert.ok('data' in result)
	assert.equal(result.data.document_number, '12345678')
	assert.equal(result.data.email, 'ana@ejemplo.com')
	assert.equal(result.data.amount, 32.9)
	assert.equal(result.data.order_number, null)
})

test('señala cada campo que falta o está mal', () => {
	const result = parseComplaint(form({ kind: 'otro', document_number: '123', email: 'ana', phone: 'abc', amount: '-5', detail: 'corto' }))
	assert.ok('errors' in result)
	assert.deepEqual(Object.keys(result.errors).sort(), ['amount', 'detail', 'document_number', 'email', 'kind', 'phone'])
})

test('un formulario vacío no pasa, y el monto es opcional', () => {
	assert.ok('errors' in parseComplaint(new FormData()))
	const result = parseComplaint(form({ amount: '' }))
	assert.ok('data' in result)
	assert.equal(result.data.amount, null)
})

test('el número de hoja usa el año de Lima', () => {
	assert.equal(complaintCode(7, '2027-01-01T03:00:00Z'), 'LR-2026-000007')
	assert.equal(complaintCode(8, '2027-01-01T06:00:00Z'), 'LR-2027-000008')
})
