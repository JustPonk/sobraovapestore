import assert from 'node:assert/strict'
import test from 'node:test'

import { openChoices, QUESTIONS, recommend, requestMessage, type AssistantOption } from '../utils/assistant.ts'
import { flavorFamilies, searchCatalog, searchPages, type SearchDoc } from '../utils/smartSearch.ts'

const doc = (brand: string, name: string, category: string, price: number, puffs: number, flavors: Array<[string, number]>): SearchDoc => ({
	name, brand, category, price, puffs, hasStock: flavors.some(([, stock]) => stock > 0), flavors: flavors.map(([flavor, stock]) => ({ name: flavor, inStock: stock > 0 })),
})
const CATALOG = [
	doc('Geekbar', 'Meloso Max 2 15000', 'Desechables', 59.9, 15000, [['Purple Haze (Uva y Frutos del Bosque)', 1], ['Stone Freeze (Menta Helada)', 3], ['Watermelon Ice (Sandia Fresca)', 6], ['Strawberry Mango (Fresa con Mango)', 1]]),
	doc('Geekbar', 'SOMAX 80k', 'Desechables', 89.9, 80000, [['Pina Colada Ice', 1], ['Peach Watermelon Mango (Durazno Sandia Mango)', 0], ['Mango Ice (Mango Mexico)', 0]]),
	doc('Geekbar', 'Pulse X 25k', 'Desechables', 84.9, 25000, [['Banana Ice (Platano Granizado)', 1], ['Cola Slush (Cola Granizada)', 0], ['Grape Slush (Uva Granizada)', 0]]),
	doc('Glucloud', 'Large 1300', 'Desechables', 22.9, 1300, [['Sour Apple (Manzana)', 2], ['Blue Berry (Arandano', 1], ['Sour Mango (Mango)', 0]]),
	doc('Glucloud', 'BOX 4000 Pod', 'Equipos', 32.9, 4000, [['Sour Mango (Mango)', 1], ['Grape Soda (Uva)', 2]]),
	doc('Glucloud', 'BOX Bateria (Pod 4000)', 'Equipos', 27.9, 0, [['Black (Negro)', 3]]),
]
const find = (query: string) => searchCatalog(CATALOG, query, (item) => item).map(({ item, flavor }) => `${item.name}${flavor === null ? '' : `: ${item.flavors[flavor].name}`}`)

test('buscador: encuentra por sabor, en español o inglés, y muestra el que coincide', () => {
	assert.equal(find('sandía')[0], 'Meloso Max 2 15000: Watermelon Ice (Sandia Fresca)')
	assert.deepEqual(find('watermelon'), find('sandia'))
	assert.deepEqual(find('menta'), ['Meloso Max 2 15000: Stone Freeze (Menta Helada)'])
	assert.deepEqual(find('arandano'), ['Large 1300: Blue Berry (Arandano'])
	assert.deepEqual(find('blueberry'), find('arandano'))
})

test('buscador: perdona errores de escritura y frases enteras', () => {
	assert.deepEqual(find('sandya'), find('sandia'))
	assert.deepEqual(find('mentha'), find('menta'))
	assert.deepEqual(find('kiero un vape de mansana'), ['Large 1300: Sour Apple (Manzana)'])
	assert.equal(find('meloso max')[0], 'Meloso Max 2 15000')
	// Ningún sabor tiene las dos cosas: muestra los que tienen una.
	assert.equal(find('mango uva').length, 5)
})

test('buscador: marca escrita separada, miles y nombres de producto', () => {
	assert.equal(find('geek bar').length, 3)
	assert.equal(find('glucloud').length, 3)
	assert.deepEqual(find('25k'), ['Pulse X 25k'])
	assert.deepEqual(find('80000'), ['SOMAX 80k'])
	assert.equal(find('bateria')[0], 'BOX Bateria (Pod 4000)')
})

test('buscador: precio, barato y duración', () => {
	assert.deepEqual(find('hasta 30 soles').sort(), ['BOX Bateria (Pod 4000)', 'Large 1300'])
	assert.equal(find('barato')[0], 'Large 1300')
	assert.equal(find('uno que dure')[0], 'SOMAX 80k')
	assert.deepEqual(find('mango hasta 40'), ['BOX 4000 Pod: Sour Mango (Mango)', 'Large 1300: Sour Mango (Mango)'])
	assert.equal(find('hasta 25k caladas')[0], 'Pulse X 25k')
})

test('buscador: lo que no existe no inventa resultados', () => {
	assert.deepEqual(find('zapatillas'), [])
	assert.deepEqual(find('   '), [])
	assert.deepEqual(find('<script>'), [])
})

test('páginas: responde a preguntas de navegación', () => {
	const first = (query: string) => searchPages(query)[0]?.title
	assert.equal(first('dónde está mi pedido'), 'Mis compras')
	assert.equal(first('cuanto cuesta el envio a provincia'), 'Envíos y entregas')
	assert.equal(first('puedo pagar con yape'), 'Cómo pagar')
	assert.equal(first('olvide mi contraseña'), 'Recuperar contraseña')
	assert.equal(first('quiero devolver un producto fallado'), 'Cambios y devoluciones')
	assert.equal(first('reclamo'), 'Libro de reclamaciones')
	assert.equal(first('mango'), undefined)
	assert.equal(first('menta'), undefined)
})

test('sabores: se clasifican solos', () => {
	assert.deepEqual(flavorFamilies('Watermelon Ice (Sandia Fresca)'), ['frutal', 'fresco'])
	assert.deepEqual(flavorFamilies('Stone Freeze (Menta Helada)'), ['fresco'])
	assert.deepEqual(flavorFamilies('Cola Slush (Cola Granizada)'), ['fresco', 'bebida'])
	assert.deepEqual(flavorFamilies('Blue Berry (Arandano'), ['frutal'])
	assert.deepEqual(flavorFamilies('Black (Negro)'), [])
})

const OPTIONS: AssistantOption[] = CATALOG.slice(0, 5).flatMap((item, p) =>
	item.flavors.filter(({ inStock }) => inStock).map(({ name }, f) => ({
		variantId: `${p}-${f}`, productId: `${p}`, name: item.name, flavor: name, slug: `${p}`, image: '', price: item.price, puffs: item.puffs ?? null, families: flavorFamilies(name), note: null,
	}))
)

test('asistente: nunca ofrece un camino sin resultados', () => {
	const [flavor, size, budget] = QUESTIONS
	for (const a of openChoices(OPTIONS, flavor, {}))
		for (const b of openChoices(OPTIONS, size, { flavor: a.value } as never))
			for (const c of openChoices(OPTIONS, budget, { flavor: a.value, size: b.value } as never))
				assert.ok(recommend(OPTIONS, { flavor: a.value, size: b.value, budget: c.value } as never).length > 0)
})

test('asistente: propone productos distintos y respeta el presupuesto', () => {
	const all = recommend(OPTIONS, {})
	assert.equal(new Set(all.map(({ productId }) => productId)).size, 3)
	assert.ok(recommend(OPTIONS, { budget: '35' }).every(({ price }) => price <= 35))
	assert.ok(recommend(OPTIONS, { size: 'grande' }).every(({ puffs }) => (puffs ?? 0) > 5000))
})

test('asistente: quien pide menta recibe primero la menta', () => {
	assert.equal(recommend(OPTIONS, { flavor: 'fresco' })[0].flavor, 'Stone Freeze (Menta Helada)')
	assert.equal(recommend(OPTIONS.map((option) => ({ ...option, note: option.productId === '4' ? 'Necesita batería' : null })), { budget: '35' })[0].name, 'Large 1300')
})

test('asistente: el mensaje de WhatsApp resume lo elegido', () => {
	assert.equal(requestMessage({ flavor: 'fresco', size: 'todos', budget: '70' }), 'Hola, busco un vape: sabor fresco o mentolado, hasta S/ 70. ¿Me ayudan a elegir?')
	assert.equal(requestMessage({}), 'Hola, ¿me ayudan a elegir un vape?')
})
