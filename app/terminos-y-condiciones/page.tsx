import type { Metadata } from 'next'
import Link from 'next/link'

import LegalPage, { type LegalSection } from '@/app/components/legal/LegalPage'
import { getBusinessIdentity } from '@/utils/business'
import { PAY_HOURS, REVIEW_HOURS } from '@/utils/checkout'
import { pageMetadata } from '@/utils/seo'
import { FREE_SHIPPING_FROM, SHIPPING_LIMA, SHIPPING_PROVINCE } from '@/utils/shipping'

export const revalidate = 3600

export const metadata: Metadata = pageMetadata({
	title: 'Términos y Condiciones',
	description: 'Cómo comprar, pagar con Yape, recibir tu pedido y pedir un cambio o devolución en Sobrao Vape Store.',
	path: '/terminos-y-condiciones',
})

export default async function TermsPage() {
	const business = await getBusinessIdentity()

	const sections: LegalSection[] = [
		{
			id: 'quienes-somos',
			title: 'Quiénes somos',
			body: (
				<>
					<p>
						Esta tienda es de <strong>{business.name}</strong>
						{business.ruc ? `, con RUC ${business.ruc}` : ''}, {business.address}. Vendemos por internet productos de vapeo para adultos.
					</p>
					<p>
						Al marcar la casilla durante tu compra aceptas estos términos. También conviene que leas la{' '}
						<Link href="/politica-de-privacidad">Política de Privacidad</Link>.
					</p>
				</>
			),
		},
		{
			id: 'mayores-de-edad',
			title: 'Solo para mayores de 18',
			body: (
				<>
					<p>
						<strong>Está prohibida la venta a menores de 18 años.</strong> Al comprar declaras que ya los cumpliste. Muchos de nuestros productos contienen
						nicotina, una sustancia adictiva.
					</p>
					<p>Podemos pedirte un documento de identidad antes de enviar el pedido. Si no podemos confirmar tu edad, lo cancelamos y te devolvemos lo que hayas pagado.</p>
				</>
			),
		},
		{
			id: 'precios-stock',
			title: 'Precios y stock',
			body: (
				<ul>
					<li>Los precios están en soles e incluyen impuestos. El envío va aparte.</li>
					<li>El precio que vale es el que ves al generar tu pedido. Si después cambia en la tienda, el tuyo se mantiene.</li>
					<li>Si un producto que ya pagaste no estuviera disponible, eliges: otro equivalente, saldo a favor o la devolución completa de tu dinero.</li>
				</ul>
			),
		},
		{
			id: 'pagos',
			title: 'Cómo comprar y pagar',
			body: (
				<>
					<p>Por ahora se paga con <strong>Yape</strong>.</p>
					<ol>
						<li>Eliges tus productos y completas tus datos de entrega.</li>
						<li>
							Generas el pedido. Lo guardamos <strong>{PAY_HOURS} horas</strong> para que pagues.
						</li>
						<li>Yapeas el monto exacto con el QR o el número que ves en tu pedido.</li>
						<li>Tocas «Ya pagué». No necesitas enviar ninguna captura.</li>
						<li>
							Una persona del equipo revisa que el pago haya llegado, en un máximo de <strong>{REVIEW_HOURS} horas</strong>, y confirma tu pedido.
						</li>
					</ol>
					<h3>Si el pago no se confirma</h3>
					<ul>
						<li>Si en {PAY_HOURS} horas no nos avisas que pagaste, el pedido se cancela solo y los productos vuelven a la tienda.</li>
						<li>Si el dinero no llegó o el monto no coincide, no podremos confirmar el pago y te contactaremos.</li>
						<li>Si tu pedido se canceló y ya habías pagado, escríbenos con tu número de pedido para resolverlo.</li>
					</ul>
				</>
			),
		},
		{
			id: 'envios-entregas',
			title: 'Envíos y entregas',
			body: (
				<>
					<p>Enviamos a todo el Perú con Shalom. El envío se paga aparte del pedido y lo coordinamos contigo.</p>
					<dl className="grid gap-px overflow-hidden rounded-2xl border border-[#2b1f97]/15 bg-[#2b1f97]/15 sm:grid-cols-3">
						{[
							['Departamento de Lima', `S/ ${SHIPPING_LIMA}`],
							['Resto del Perú', `S/ ${SHIPPING_PROVINCE}`],
							[`Desde S/ ${FREE_SHIPPING_FROM} en productos`, 'Gratis'],
						].map(([place, cost]) => (
							<div key={place} className="bg-white p-4">
								<dt className="text-[0.95rem] leading-snug">{place}</dt>
								<dd className="mt-1 text-xl font-black text-[#2b1f97]">{cost}</dd>
							</div>
						))}
					</dl>
					<p>Para el envío gratis cuenta el total de productos con las ofertas ya aplicadas y antes de usar un cupón.</p>
					<h3>Cuánto demora</h3>
					<p>
						Contando desde que despachamos: <strong>24 a 72 horas hábiles</strong> en Lima Metropolitana y <strong>3 a 7 días hábiles</strong> en provincias. Son tiempos
						estimados. Si hay un retraso, hacemos el seguimiento y te mantenemos al tanto.
					</p>
					<h3>Al recibirlo</h3>
					<ul>
						<li>Revisa el paquete. Si llega golpeado o abierto, toma fotos y avísanos cuanto antes.</li>
						<li>Revisa bien tu dirección antes de generar el pedido. Si el paquete regresa porque estaba mal escrita o no había quien lo reciba, el nuevo envío lo pagas tú.</li>
					</ul>
				</>
			),
		},
		{
			id: 'cambios-devoluciones',
			title: 'Cambios y devoluciones',
			body: (
				<>
					<h3>Si llegó con una falla o no es lo que pediste</h3>
					<p>
						Escríbenos con tu número de pedido y fotos o un video. Si puedes, hazlo en las primeras <strong>48 horas hábiles</strong>: así lo resolvemos más rápido. Puedes
						pedir la reparación, el cambio o la devolución de tu dinero, y nosotros pagamos el envío de regreso.
					</p>
					<p>Esto vale también para productos en oferta, aunque ya los hayas abierto o no tengas la caja.</p>
					<h3>Si cambiaste de opinión</h3>
					<p>
						Tienes <strong>7 días</strong> desde que lo recibes. Como son productos de uso personal, los aceptamos solo si no los abriste ni los usaste. En este caso el envío de
						regreso lo pagas tú.
					</p>
				</>
			),
		},
		{
			id: 'cancelaciones',
			title: 'Cancelar un pedido',
			body: (
				<ul>
					<li>Puedes cancelarlo sin costo mientras no lo hayamos despachado.</li>
					<li>
						Si ya habías pagado, te devolvemos el dinero por el mismo medio en un máximo de <strong>10 días hábiles</strong>.
					</li>
					<li>Podemos cancelar un pedido si detectamos fraude o datos falsos.</li>
				</ul>
			),
		},
		{
			id: 'reclamos',
			title: 'Reclamos',
			body: (
				<>
					<p>
						Escríbenos por WhatsApp al <a href="https://wa.me/51960714471" target="_blank" rel="noreferrer">960 714 471</a> o a{' '}
						<a href="mailto:admin@sobraostore.com">admin@sobraostore.com</a>. También tienes nuestro{' '}
						<Link href="/libro-de-reclamaciones">Libro de Reclamaciones</Link>, que respondemos en un máximo de 15 días hábiles.
					</p>
					<p>Usarlo no te impide acudir a Indecopi.</p>
				</>
			),
		},
		{
			id: 'otros',
			title: 'Contenido, cambios y ley',
			body: (
				<ul>
					<li>Los logos, fotos, textos y diseños de esta web son de Sobrao o de sus marcas. Para usarlos necesitas permiso por escrito.</li>
					<li>Si cambiamos estos términos, publicamos aquí la nueva versión. A tu compra se le aplica la que estaba vigente cuando generaste el pedido.</li>
					<li>Se aplican las leyes del Perú, incluido el Código de Protección y Defensa del Consumidor. Nada de lo escrito aquí reduce los derechos que te da la ley.</li>
				</ul>
			),
		},
	]

	return (
		<LegalPage
			path="/terminos-y-condiciones"
			title="Términos y Condiciones"
			updated="25 de diciembre de 2026"
			intro="Las reglas de tu compra, explicadas sin vueltas: cómo pagas, cuándo llega y qué hacer si algo sale mal."
			summary={[
				{ title: 'Solo para mayores de 18', text: 'Podemos pedirte un documento antes de enviar.' },
				{ title: `${PAY_HOURS} horas para pagar`, text: 'Yapeas el monto exacto y tocas «Ya pagué».' },
				{ title: `Envío gratis desde S/ ${FREE_SHIPPING_FROM}`, text: `Si no, S/ ${SHIPPING_LIMA} en Lima y S/ ${SHIPPING_PROVINCE} al resto del Perú, aparte del pedido.` },
				{ title: '¿Llegó con falla?', text: 'Lo reparamos, lo cambiamos o te devolvemos el dinero.' },
			]}
			sections={sections}
		/>
	)
}
