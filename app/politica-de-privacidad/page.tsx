import type { Metadata } from 'next'
import Link from 'next/link'

import LegalPage, { type LegalSection } from '@/app/components/legal/LegalPage'
import { getBusinessIdentity } from '@/utils/business'
import { pageMetadata } from '@/utils/seo'

export const revalidate = 3600

export const metadata: Metadata = pageMetadata({
	title: 'Política de Privacidad',
	description: 'Qué datos guarda Sobrao Vape Store, para qué los usa, con quién los comparte y cómo pedir que los corrijamos o borremos.',
	path: '/politica-de-privacidad',
})

const DATA: Array<{ when: string; what: string; why: string }> = [
	{ when: 'Al comprar', what: 'Nombre de quien recibe, celular, correo y dirección.', why: 'Preparar tu pedido, enviarlo y avisarte cómo va.' },
	{ when: 'Al pagar', what: 'El monto y el momento en que nos avisas. No pedimos capturas ni datos de tu cuenta de Yape.', why: 'Confirmar que el pago llegó.' },
	{ when: 'Al crear una cuenta', what: 'Nombre, correo y contraseña. La contraseña se guarda cifrada: nadie del equipo puede verla. Si entras con Google, recibimos tu nombre, correo y foto; nunca tu contraseña.', why: 'Que entres a tu cuenta y veas tus compras.' },
	{ when: 'En tu perfil, si quieres', what: 'Foto, marco y título.', why: 'Mostrarlos junto a tu nombre y la inicial de tu apellido en tus reseñas. Nunca mostramos cuánto compraste.' },
	{ when: 'Al dejar un reclamo', what: 'Los datos que pide la hoja del Libro de Reclamaciones.', why: 'Responderte y cumplir la ley.' },
	{ when: 'Automáticamente al pedir', what: 'Dirección IP, tipo de navegador y la hora en que aceptaste los términos. También la IP al probar un cupón.', why: 'Prevenir fraudes y tener constancia de tu aceptación.' },
]

const RIGHTS = [
	['Saber', 'qué datos tuyos tenemos y para qué los usamos.'],
	['Corregir', 'lo que esté mal o desactualizado.'],
	['Borrar', 'lo que ya no haga falta, salvo lo que la ley nos obliga a guardar.'],
	['Oponerte', 'a un uso determinado de tus datos.'],
	['Llevarte tus datos', 'en un formato que puedas usar en otro lugar.'],
	['Retirar tu permiso', 'cuando quieras. No afecta lo que ya se hizo antes.'],
]

export default async function PrivacyPage() {
	const business = await getBusinessIdentity()

	const sections: LegalSection[] = [
		{
			id: 'responsable',
			title: 'Quién cuida tus datos',
			body: (
				<p>
					<strong>{business.name}</strong>
					{business.ruc ? `, con RUC ${business.ruc}` : ''}, {business.address}. Seguimos la Ley N.º 29733, de Protección de Datos Personales, y su reglamento, el Decreto
					Supremo N.º 016-2024-JUS.
				</p>
			),
		},
		{
			id: 'que-guardamos',
			title: 'Qué guardamos y para qué',
			body: (
				<dl className="divide-y divide-[#2b1f97]/15 rounded-2xl border border-[#2b1f97]/15 bg-white">
					{DATA.map(({ when, what, why }) => (
						<div key={when} className="p-4 sm:p-5">
							<dt className="font-bold text-[#0e0c33]">{when}</dt>
							<dd className="mt-1">{what}</dd>
							<dd className="mt-1 text-[0.98rem]">
								<strong>Para:</strong> {why.charAt(0).toLowerCase() + why.slice(1)}
							</dd>
						</div>
					))}
				</dl>
			),
		},
		{
			id: 'permiso',
			title: 'Por qué podemos usarlos',
			body: (
				<ul>
					<li>Porque nos das tu permiso al marcar la casilla, que nunca viene marcada.</li>
					<li>Porque sin ellos no podríamos venderte ni enviarte tu pedido.</li>
					<li>Porque la ley nos obliga, por ejemplo con los comprobantes de pago y el Libro de Reclamaciones.</li>
				</ul>
			),
		},
		{
			id: 'con-quien',
			title: 'Con quién los compartimos',
			body: (
				<>
					<p>
						<strong>No vendemos ni alquilamos tus datos.</strong> Solo los usan quienes hacen posible tu compra:
					</p>
					<ul>
						<li><strong>Shalom:</strong> nombre, celular y dirección, para entregarte el pedido.</li>
						<li><strong>Supabase:</strong> guarda la base de datos de la tienda.</li>
						<li><strong>Hostinger:</strong> aloja la web y el correo con el que te escribimos.</li>
						<li><strong>Google:</strong> si inicias sesión con su cuenta. Además, su sistema reCAPTCHA recibe tu dirección IP y datos de tu navegador para distinguir personas de programas automáticos.</li>
						<li><strong>Sunat:</strong> los datos del comprobante de pago, cuando corresponde.</li>
					</ul>
					<p>Algunos de estos servicios guardan información en servidores fuera del Perú.</p>
				</>
			),
		},
		{
			id: 'cuanto-tiempo',
			title: 'Cuánto tiempo los guardamos',
			body: (
				<ul>
					<li><strong>Pedidos y aceptación de los términos:</strong> al menos 5 años, o más si la ley tributaria lo pide.</li>
					<li><strong>Tu cuenta:</strong> mientras la uses. Si pides borrarla, conservamos solo lo que la ley obliga.</li>
				</ul>
			),
		},
		{
			id: 'cookies',
			title: 'Cookies',
			body: (
				<>
					<p>Usamos solo las necesarias para que la tienda funcione: recordar tu carrito (30 días) y mantener tu sesión abierta. Tu navegador también recuerda que confirmaste tu edad y lo que ibas escribiendo al comprar. Google reCAPTCHA puede usar las suyas.</p>
					<p>No usamos cookies de publicidad. Contamos visitas en totales, sin guardar tu IP ni nada que te identifique.</p>
				</>
			),
		},
		{
			id: 'seguridad',
			title: 'Cómo los protegemos',
			body: (
				<>
					<p>La web usa conexión cifrada y cada cliente solo puede ver sus propios pedidos y direcciones. Cada pedido tiene además un enlace privado para pagarlo: no muestra tu nombre ni tu dirección, pero no lo compartas.</p>
					<p>Si ocurriera un problema que afecte tus datos, lo contendremos y avisaremos a la autoridad y a ti según lo que exige la ley.</p>
				</>
			),
		},
		{
			id: 'tus-derechos',
			title: 'Tus derechos',
			body: (
				<>
					<p>Puedes pedirnos, gratis y en cualquier momento:</p>
					<ul>
						{RIGHTS.map(([name, text]) => (
							<li key={name}>
								<strong>{name}</strong> {text}
							</li>
						))}
					</ul>
					<h3>Cómo pedirlo</h3>
					<p>
						Escribe a <a href="mailto:admin@sobraostore.com?subject=Mis%20datos%20personales">admin@sobraostore.com</a> desde el correo con el que compraste y dinos qué
						necesitas. Si hace falta, te pediremos confirmar tu identidad. Respondemos dentro del plazo que fija la ley y nunca en más de 15 días hábiles.
					</p>
					<p>Si no quedas conforme, puedes acudir a la Autoridad Nacional de Protección de Datos Personales.</p>
				</>
			),
		},
		{
			id: 'menores',
			title: 'Menores de edad',
			body: <p>Esta tienda es solo para mayores de 18. Si vemos que una cuenta es de un menor, la cerramos y borramos sus datos.</p>,
		},
		{
			id: 'cambios',
			title: 'Cambios a esta política',
			body: (
				<p>
					Si la cambiamos, publicamos aquí la nueva versión con su fecha. Si el cambio afecta tus derechos, te avisaremos antes por correo o en la web. Las reglas de compra están en
					los <Link href="/terminos-y-condiciones">Términos y Condiciones</Link>.
				</p>
			),
		},
	]

	return (
		<LegalPage
			path="/politica-de-privacidad"
			title="Política de Privacidad"
			updated="25 de diciembre de 2026"
			intro="Qué datos tuyos guardamos, para qué, y cómo pedir que los corrijamos o borremos."
			summary={[
				{ title: 'Solo lo necesario', text: 'Lo que hace falta para venderte, enviarte tu pedido y avisarte cómo va.' },
				{ title: 'No vendemos tus datos', text: 'Tampoco usamos cookies de publicidad.' },
				{ title: 'Tu Yape es tuyo', text: 'No pedimos capturas ni datos de tu cuenta.' },
				{ title: 'Tú decides', text: 'Pide ver, corregir o borrar tus datos cuando quieras.' },
			]}
			sections={sections}
		/>
	)
}
