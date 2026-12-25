import assert from 'node:assert/strict'
import { test } from 'node:test'

import { lapProgress } from '../utils/rewards.ts'

test('premios: cada S/ 500 empieza una vuelta nueva', () => {
	assert.deepEqual(lapProgress(0), { lap: 0, amount: 0 })
	assert.deepEqual(lapProgress(439.4), { lap: 0, amount: 439.4 })
	assert.deepEqual(lapProgress(499.99), { lap: 0, amount: 499.99 })
	assert.deepEqual(lapProgress(500), { lap: 1, amount: 0 })
	assert.deepEqual(lapProgress(1150.5), { lap: 2, amount: 150.5 })
	assert.deepEqual(lapProgress(0.1 + 0.2 + 499.7), { lap: 1, amount: 0 })
})
