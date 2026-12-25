import { Suspense } from 'react'

import AuthShell from '@/app/components/auth/AuthShell'
import RegisterForm from './RegisterForm'

export const metadata = {
	title: 'Crear cuenta',
	robots: { index: false },
	description: 'Crea tu cuenta en Sobrao Vape para guardar direcciones, seguir el estado de tus pedidos y agilizar el checkout.',
}

export default function RegisterPage() {
	return (
		<AuthShell tab="register" title="Crea tu cuenta" subtitle="Toma menos de un minuto. Guarda tus direcciones y sigue tus pedidos.">
			<Suspense fallback={null}>
				<RegisterForm />
			</Suspense>
		</AuthShell>
	)
}
