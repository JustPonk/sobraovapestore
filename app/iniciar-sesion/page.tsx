import { Suspense } from 'react'

import AuthShell from '@/app/components/auth/AuthShell'
import LoginForm from './LoginForm'

export const metadata = {
	title: 'Iniciar sesión',
	robots: { index: false },
	description: 'Ingresa con tu cuenta para ver tus pedidos, guardar direcciones y agilizar tu próxima compra.',
}

export default function LoginPage() {
	return (
		<AuthShell tab="login" title="¡Hola de nuevo!" subtitle="Entra para ver tus pedidos y comprar más rápido.">
			<Suspense fallback={null}>
				<LoginForm />
			</Suspense>
		</AuthShell>
	)
}
