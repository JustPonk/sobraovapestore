import type { Metadata } from 'next'
import localFont from 'next/font/local'
import FloatingActions from './components/floatingActions/floatingActions'
import AgeGate from './components/ageGate/AgeGate'
import './globals.css'

const satoshi = localFont({
	src: [
		{ path: './fonts/Satoshi-Regular.woff2', weight: '400', style: 'normal' },
		{ path: './fonts/Satoshi-Medium.woff2', weight: '500', style: 'normal' },
		{ path: './fonts/Satoshi-Bold.woff2', weight: '700', style: 'normal' },
		{ path: './fonts/Satoshi-Black.woff2', weight: '900', style: 'normal' },
	],
	variable: '--font-satoshi',
	display: 'swap',
})

const thunder = localFont({
	src: './fonts/Thunder-BoldLC.otf',
	weight: '900',
	style: 'normal',
	variable: '--font-thunder',
	display: 'swap',
})

export const metadata: Metadata = {
	metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'https://sobraostore.com'),
	title: {
		default: 'Sobrao Vape Store | Vapes originales en Lima',
		template: '%s | Sobrao Vape Store',
	},
	description:
		'Tienda online de vapes originales en Lima. Descubre desechables, pods, recargables, promociones y entrega rápida.',
	keywords: [
		'Sobrao Vape Store',
		'vapes Lima',
		'vapes originales',
		'vapes desechables',
		'pods',
		'vapes recargables',
	],
	alternates: { canonical: '/' },
	openGraph: {
		type: 'website',
		locale: 'es_PE',
		url: '/',
		siteName: 'Sobrao Vape Store',
		title: 'Sobrao Vape Store | Vapes originales en Lima',
		description:
			'Tienda online de vapes originales en Lima, con promociones y entrega rápida.',
	},
	twitter: {
		card: 'summary',
		title: 'Sobrao Vape Store | Vapes originales en Lima',
		description:
			'Tienda online de vapes originales en Lima, con promociones y entrega rápida.',
	},
	robots: { index: true, follow: true },
}

export default function RootLayout({
	children,
}: {
	children: React.ReactNode
}) {
	return (
		<html lang="es" className={`${satoshi.variable} ${thunder.variable}`}>
			<body className={satoshi.className}>
				<AgeGate />
				{children}
				<FloatingActions />
			</body>
		</html>
	)
}
