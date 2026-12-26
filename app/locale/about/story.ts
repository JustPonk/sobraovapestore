/** Textos de Nosotros. Para cambiar lo que dice la página basta con editar este archivo. */

export interface StoryScene {
	id: string
	/** Nombre corto: sale en la pantalla del equipo y en los puntos de navegación. */
	name: string
	title: string
	text: string
	/** Color de fondo de la escena; `light` = texto oscuro. */
	background: string
	light?: boolean
}

export const STORY: StoryScene[] = [
	{
		id: 'sobrao',
		name: 'Sobrao',
		title: 'Sobrao.\nSin vueltas.',
		text: 'Somos una tienda peruana de vapes originales. Trabajamos desde San Miguel, Lima, y esto es lo que hay por dentro.',
		background: '#0a0826',
	},
	{
		id: 'socios',
		name: 'Dos socios',
		title: 'Dos socios, una marca',
		text: 'Uno diseña lo que ves: la imagen, las publicaciones, la forma de hablarte. El otro programa lo que lo hace funcionar.',
		background: '#2b1f97',
	},
	{
		id: 'claro',
		name: 'Hablamos claro',
		title: 'Hablamos claro',
		text: 'Precio a la vista, stock al día y una persona que te responde por WhatsApp. Eso es «sin vueltas».',
		background: '#dedcff',
		light: true,
	},
	{
		id: 'por-dentro',
		name: 'Hecho en casa',
		title: 'Hecho en casa',
		text: 'La tienda donde compras y el sistema que mueve cada pedido los programamos nosotros, pieza por pieza.',
		background: '#0e0c33',
	},
	{
		id: 'lo-que-sigue',
		name: 'Lo que sigue',
		title: 'Lo que sigue',
		text: 'Queremos más orden, mejores herramientas y una marca que crezca contigo. Paso a paso, y contándotelo claro.',
		background: '#1a1266',
	},
	{
		id: 'ya-nos-conoces',
		name: 'Ya nos conoces',
		title: 'Ya nos conoces',
		text: 'Ahora te toca a ti. Mira la tienda o escríbenos y te ayudamos a elegir.',
		background: '#ff4f79',
		light: true,
	},
]

/** Marca que va al frente en «Lo que sigue», tal como figura en el catálogo. */
export const FEATURED_BRAND = 'geekbar'

/** Partes del sistema que se señalan en la escena «Hecho en casa». */
export const SYSTEM_PARTS = [
	{ part: 'screen', label: 'Catálogo' },
	{ part: 'board', label: 'Pedidos' },
	{ part: 'batteries', label: 'Inventario' },
	{ part: 'tank', label: 'Clientes' },
	{ part: 'base', label: 'Boletas' },
] as const

export type SystemPart = (typeof SYSTEM_PARTS)[number]['part']
