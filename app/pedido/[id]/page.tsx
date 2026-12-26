import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { getSupportWhatsappSetting, getYapeAccountSetting } from '@/app/actions'
import Footer from '@/app/components/footer/footer'
import Navbar from '@/app/components/navbar/navbar'
import { storefrontFrameClass } from '@/app/locale/store/storeStyles'
import { PAY_HOURS, paymentStage } from '@/utils/checkout'
import { hasFreeShippingNote, SHIPPING_LIMA, SHIPPING_PROVINCE } from '@/utils/shipping'
import { createAdminClient } from '@/utils/supabase/admin'
import { createClient } from '@/utils/supabase/server'
import OrderPayment from './OrderPayment'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
	title: 'Tu pedido',
	robots: { index: false, follow: false },
	// La dirección identifica el pedido: no se comparte con otros sitios.
	referrer: 'same-origin',
}

const DEFAULT_WHATSAPP = '51960714471'

/** Pago y estado de un pedido. Se abre con el enlace, sin sesión, así que no muestra datos personales. */
export default async function PedidoPage({ params }: { params: Promise<{ id: string }> }) {
	const { id } = await params
	if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound()

	const { data: order, error } = await createAdminClient()
		.from('orders')
		.select('id, order_number, status, total, notes, created_at, contact_department, payments(status, reported_at)')
		.eq('id', id)
		.maybeSingle()
	if (error) throw new Error(error.message)
	if (!order) notFound()

	const [yape, support, session] = await Promise.all([
		getYapeAccountSetting().catch(() => null),
		getSupportWhatsappSetting().catch(() => null),
		createClient()
			.then((supabase) => supabase.auth.getUser())
			.catch(() => null),
	])
	const reported = order.payments.some((payment) => payment.reported_at)

	return (
		<div className="min-h-screen bg-[#f1efff] text-slate-900">
			<div className="fixed inset-x-0 top-0 z-[60]"><Navbar /></div>
			<main className="pt-24 sm:pt-28">
				<div className={`${storefrontFrameClass} py-6 sm:py-8`}>
					<OrderPayment
						id={order.id}
						number={order.order_number}
						total={Number(order.total) || 0}
						stage={paymentStage(order.status, reported)}
						deadline={new Date(new Date(order.created_at).getTime() + PAY_HOURS * 3600000).toISOString()}
						shipping={hasFreeShippingNote(order.notes) ? 0 : order.contact_department === 'Lima' ? SHIPPING_LIMA : SHIPPING_PROVINCE}
						yapePhone={(yape?.data?.phone ?? '').replace(/\D/g, '')}
						whatsapp={support?.data || DEFAULT_WHATSAPP}
						signedIn={Boolean(session?.data.user)}
					/>
				</div>
			</main>
			<Footer />
		</div>
	)
}
