import assert from 'node:assert/strict'
import { test } from 'node:test'

import { resolveLook, type LookRow } from '../utils/looks.ts'

const row = (values: Partial<LookRow>): LookRow => ({ title: null, title_top: null, frame: null, frame_top: null, picture: null, photo_path: null, ...values })

test('perfil: sin elegir nada muestra lo último desbloqueado', () => {
	assert.equal(resolveLook(149.99, null, null).title.id, 'cliente')
	assert.equal(resolveLook(300, null, null).title.id, 'magnate')
	assert.equal(resolveLook(400, null, null).frame, 'animado')
})

test('perfil: respeta lo elegido hasta desbloquear algo nuevo', () => {
	const chosen = row({ title: 'cliente', title_top: 'magnate', frame: 'ninguno', frame_top: 'color' })
	assert.equal(resolveLook(310, chosen, null).title.id, 'cliente')
	assert.equal(resolveLook(310, chosen, null).frame, 'ninguno')
	assert.equal(resolveLook(500, chosen, null).title.id, 'leyenda')
	assert.equal(resolveLook(500, chosen, null).frame, 'dorado')
})

test('perfil: nada bloqueado se puede mostrar', () => {
	assert.equal(resolveLook(150, row({ title: 'leyenda', title_top: 'vip' }), null).title.id, 'vip')
	assert.deepEqual(resolveLook(49, row({ picture: 'nube' }), null).picture, { kind: 'inicial' })
	assert.deepEqual(resolveLook(149, row({ picture: 'foto' }), 'https://x/f.webp').picture, { kind: 'inicial' })
	assert.deepEqual(resolveLook(150, row({ picture: 'foto' }), null).picture, { kind: 'inicial' })
	assert.deepEqual(resolveLook(150, row({ picture: 'foto' }), 'https://x/f.webp').picture, { kind: 'foto', url: 'https://x/f.webp' })
})
