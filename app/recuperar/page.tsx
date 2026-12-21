import AuthShell from '@/app/components/auth/AuthShell'
import RecoverForm from './RecoverForm'

export const metadata = {
	title: 'Recuperar contraseña · Sobrao Vape Store',
	description: 'Te enviamos un enlace para crear una contraseña nueva.',
	robots: { index: false },
}

export default function RecoverPage() {
	return (
		<AuthShell tab={null} title="Recupera tu contraseña" subtitle="Escribe el correo de tu cuenta y te enviaremos un enlace para crear una nueva.">
			<RecoverForm />
		</AuthShell>
	)
}
