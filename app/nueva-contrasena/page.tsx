import AuthShell from '@/app/components/auth/AuthShell'
import NewPasswordForm from './NewPasswordForm'

export const metadata = {
	title: 'Nueva contraseña · Sobrao Vape Store',
	robots: { index: false },
}

export default function NewPasswordPage() {
	return (
		<AuthShell tab={null} title="Crea tu nueva contraseña" subtitle="Elige una contraseña que recuerdes. Con ella entrarás desde ahora.">
			<NewPasswordForm />
		</AuthShell>
	)
}
