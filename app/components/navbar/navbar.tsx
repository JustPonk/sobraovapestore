'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { Menu, ShoppingCart, User, X } from 'lucide-react'
import GlassButton from '../glassButton/glassButton'
import SearchBar, { SearchBarTrigger, useNavbarSearch } from './components/searchBar'
import { navbarStyles } from './styles/navbarStyles'
import { createClient as createBrowserClient } from '@/utils/supabase/client'
import type { User as SupabaseUser } from '@supabase/supabase-js'

const simpleLinks = [
	{ label: 'Tienda', href: '/tienda' },
	{ label: 'Nosotros', href: '/nosotros' },
]

const guestLinks = [
	{ label: 'Iniciar sesión', href: '/iniciar-sesion' },
	{ label: 'Registrarse', href: '/registro' },
]

const userLinks = [
	{ label: 'Mis compras', href: '/mis-compras' },
	{ label: 'Mi perfil', href: '/mi-perfil' },
	{ label: 'Beneficios', href: '/beneficios', disabled: true },
]

type AccountLink = { label: string; href: string; disabled?: boolean; action?: 'signOut' }

function secondsUntilLimaMidnight() {
	const limaNow = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Lima' }))
	const midnight = new Date(limaNow)
	midnight.setHours(24, 0, 0, 0)
	return Math.max(0, Math.floor((midnight.getTime() - limaNow.getTime()) / 1000))
}

function formatCountdown(totalSeconds: number) {
	const hours = Math.floor(totalSeconds / 3600)
	const minutes = Math.floor((totalSeconds % 3600) / 60)
	const seconds = totalSeconds % 60
	return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, '0')).join(':')
}

export default function Navbar() {
	const [isUserOpen, setIsUserOpen] = useState(false)
	const [isScrolled, setIsScrolled] = useState<boolean>(false)
	const [isPromoVisible, setIsPromoVisible] = useState(true)
	const [promoSeconds, setPromoSeconds] = useState(0)
	const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
	const [isNavbarExpanded, setIsNavbarExpanded] = useState(false)
	const [isLogoHovered, setIsLogoHovered] = useState(false)
	const [isLogoVariantActive, setIsLogoVariantActive] = useState(false)
	const [showLogoSlogan, setShowLogoSlogan] = useState(false)
	const [currentUser, setCurrentUser] = useState<SupabaseUser | null>(null)
	const [, startTransition] = useTransition()
	const router = useRouter()

	const navbarRef = useRef<HTMLElement | null>(null)
	const userMenuRef = useRef<HTMLDivElement | null>(null)
	const navbarExpandTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
	const logoHoverTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
	const logoVariantTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
	const logoSloganTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
	const search = useNavbarSearch()
	const pathname = usePathname()

	useEffect(() => {
		let cancelled = false
		const sb = createBrowserClient()
		sb.auth.getUser().then(({ data }) => {
			if (cancelled) return
			setCurrentUser(data.user ?? null)
		})
		const {
			data: { subscription },
		} = sb.auth.onAuthStateChange((_event, session) => {
			setCurrentUser(session?.user ?? null)
			startTransition(() => router.refresh())
		})
		return () => {
			cancelled = true
			subscription?.unsubscribe()
		}
	}, [router])

	const isLoggedIn = Boolean(currentUser)
	const accountDisplayName = (() => {
		const md = currentUser?.user_metadata
		const fullName = md?.full_name || md?.fullName || md?.name
		if (typeof fullName === 'string' && fullName.trim()) return fullName.trim().split(/\s+/)[0]
		const email = currentUser?.email
		if (email) return email.split('@')[0]
		return 'Mi cuenta'
	})()

	async function handleSignOut() {
		const sb = createBrowserClient()
		try {
			await sb.auth.signOut()
		} catch {
			// no-op: onAuthStateChange limpia el estado
		}
		setIsUserOpen(false)
		setIsMobileMenuOpen(false)
		router.refresh()
	}

	const accountLinks: AccountLink[] = isLoggedIn
		? [
				{
					label: `Hola, ${accountDisplayName}`,
					href: '#account-header',
					disabled: true,
				},
				...userLinks,
				{ label: 'Cerrar sesión', href: '#logout', action: 'signOut' },
		  ]
		: guestLinks

	// Only the main page (/) has the hero section directly behind the navbar.
	// On every other route we lock the navbar into the compact solid-blue
	// "scrolled" look — no transparency, no padding/logo-shrink animation.
	const isHome = pathname === '/'
	const useSolidHeader = !isHome || isScrolled

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			if (!userMenuRef.current?.contains(event.target as Node)) {
				setIsUserOpen(false)
			}
		}

		const handleEscape = (event: KeyboardEvent) => {
			if (event.key === 'Escape') {
				setIsUserOpen(false)
				setIsMobileMenuOpen(false)
			}
		}

		document.addEventListener('mousedown', handleClickOutside)
		document.addEventListener('keydown', handleEscape)

		return () => {
			document.removeEventListener('mousedown', handleClickOutside)
			document.removeEventListener('keydown', handleEscape)
		}
	}, [])

	useEffect(() => {
		const handleScroll = () => {
			const atTop = window.scrollY <= 8
			setIsPromoVisible(atTop)
			if (!isHome) {
				setIsScrolled(true)
				return
			}
			if (atTop) {
				setIsScrolled(false)
				return
			}
			setIsScrolled(true)
		}

		handleScroll()
		window.addEventListener('scroll', handleScroll, { passive: true })

		return () => {
			window.removeEventListener('scroll', handleScroll)
		}
	}, [isHome])

	useEffect(() => {
		const updateCountdown = () => setPromoSeconds(secondsUntilLimaMidnight())
		updateCountdown()
		const timer = window.setInterval(updateCountdown, 1000)
		return () => window.clearInterval(timer)
	}, [])

	useEffect(() => {
		const header = navbarRef.current
		if (!header) return

		const syncSubnavOffset = () => {
			document.documentElement.style.setProperty('--sobrao-navbar-height', `${header.getBoundingClientRect().height}px`)
		}

		syncSubnavOffset()
		const observer = new ResizeObserver(syncSubnavOffset)
		observer.observe(header)
		return () => {
			observer.disconnect()
			document.documentElement.style.removeProperty('--sobrao-navbar-height')
		}
	}, [])

	useEffect(() => () => {
		if (navbarExpandTimerRef.current) clearTimeout(navbarExpandTimerRef.current)
		if (logoHoverTimerRef.current) clearTimeout(logoHoverTimerRef.current)
		if (logoVariantTimerRef.current) clearTimeout(logoVariantTimerRef.current)
		if (logoSloganTimerRef.current) clearTimeout(logoSloganTimerRef.current)
	}, [])

	const handleLogoMouseEnter = () => {
		if (navbarExpandTimerRef.current) clearTimeout(navbarExpandTimerRef.current)
		if (logoHoverTimerRef.current) clearTimeout(logoHoverTimerRef.current)
		if (logoVariantTimerRef.current) clearTimeout(logoVariantTimerRef.current)
		if (logoSloganTimerRef.current) clearTimeout(logoSloganTimerRef.current)
		navbarExpandTimerRef.current = setTimeout(() => setIsNavbarExpanded(true), 500)
		logoHoverTimerRef.current = setTimeout(() => setIsLogoHovered(true), 1000)
		logoVariantTimerRef.current = setTimeout(() => setIsLogoVariantActive(true), 2500)
		logoSloganTimerRef.current = setTimeout(() => setShowLogoSlogan(true), 2000)
	}

	const handleLogoMouseLeave = () => {
		if (navbarExpandTimerRef.current) clearTimeout(navbarExpandTimerRef.current)
		if (logoHoverTimerRef.current) clearTimeout(logoHoverTimerRef.current)
		if (logoVariantTimerRef.current) clearTimeout(logoVariantTimerRef.current)
		if (logoSloganTimerRef.current) clearTimeout(logoSloganTimerRef.current)
		setIsNavbarExpanded(false)
		setIsLogoHovered(false)
		setIsLogoVariantActive(false)
		setShowLogoSlogan(false)
	}

	const openMobileSearch = () => {
		setIsMobileMenuOpen(false)
		search.toggleMobile()
	}

	const openMobileMenu = () => {
		search.closeMobile()
		setIsMobileMenuOpen((current) => !current)
	}

	return (
		<header
			ref={navbarRef}
			className={`${navbarStyles.headerBase} ${
				useSolidHeader ? navbarStyles.headerScrolled : navbarStyles.headerTop
			}`}
		>
			<div
				data-promo-bar
				className={`overflow-hidden bg-[#FF4F79] transition-[max-height,opacity,transform] duration-700 ease-out ${
					isPromoVisible
						? 'max-h-11 translate-y-0 opacity-100'
						: 'pointer-events-none max-h-0 -translate-y-full opacity-0'
				}`}
			>
				<Link
					href="/tienda?filter=promociones"
					className="mx-auto flex h-10 w-full max-w-[1920px] items-center justify-center gap-2 px-3 text-center text-[0.65rem] font-black uppercase tracking-[0.12em] text-[#0E0C33] transition hover:bg-white/15 sm:text-xs"
					aria-label="Ver promociones vigentes"
				>
					<span>Promociones terminan en</span>
					<span className="rounded-md bg-[#0E0C33] px-2 py-1 font-mono text-[0.72rem] tracking-[0.1em] text-[#DEDCFF] sm:text-sm">
						{formatCountdown(promoSeconds)}
					</span>
					<span className="hidden sm:inline">Ver promociones →</span>
				</Link>
			</div>
			<div
				className={`${navbarStyles.container} ${
					isScrolled ? navbarStyles.containerScrolled : navbarStyles.containerTop
				} ${isNavbarExpanded ? '!py-4 md:!py-3.5' : ''}`}
			>
				{/* LEFT: logo only, pinned to the start of the row */}
				<div
					className="relative flex min-w-0 items-start gap-3 md:gap-4"
					onMouseEnter={handleLogoMouseEnter}
					onMouseLeave={handleLogoMouseLeave}
				>
					<div
						className={`${navbarStyles.logoWrapBase} ${
							isScrolled ? navbarStyles.logoWrapScrolled : navbarStyles.logoWrapTop
						} ${isLogoHovered ? 'navbar-logo-grow' : ''}`}
					>
					<Link
						href="/"
						className={`group block h-full w-full ${isLogoVariantActive ? 'logo-variants-active' : ''}`}
						aria-label="Ir al inicio"
					>
						<Image
							src="/LOGO_SOBRAO_WHITE.png"
							alt="Sobrao Vape Store"
							fill
							priority
							sizes="(max-width: 768px) 140px, 208px"
							className="logo-white-variant scale-[0.86] object-cover object-[center_45%] sm:scale-75"
						/>
						<Image
							src="/LOGO-VARIANTE-CROMATICA.png"
							alt=""
							aria-hidden="true"
							fill
							priority
							sizes="(max-width: 768px) 140px, 208px"
							className="logo-chromatic-variant pointer-events-none scale-[0.86] object-cover object-[center_45%] sm:scale-75"
						/>
					</Link>
					</div>
					<span
						className={`pointer-events-none absolute bottom-0 left-full ml-4 hidden whitespace-nowrap font-black italic tracking-[0.06em] text-[#DEDCFF] transition-[opacity,transform] duration-300 md:inline-block ${
							showLogoSlogan ? 'translate-x-0 opacity-100' : '-translate-x-2 opacity-0'
						}`}
					>
						SIN VUELTAS!
					</span>
				</div>

				<SearchBar
					mode="desktop"
					isOpen={search.isDesktopOpen}
					value={search.value}
					inputRef={search.inputRef}
					wrapRef={search.wrapRef}
					onOpen={search.openDesktop}
					onValueChange={search.setValue}
					onClose={() => search.setDesktopOpen(false)}
				/>

				{/* RIGHT: Tienda, Nosotros, Carrito, Persona — in that order.
				    Tienda/Nosotros are text buttons that only fit from md up;
				    below that they live in the hamburger panel instead. */}
				<div className={navbarStyles.actions}>
					<nav className={navbarStyles.navLinks}>
						{simpleLinks.map((item) => (
							<GlassButton
								key={item.label}
								variant="default"
								href={item.href}
								className={navbarStyles.navButton}
							>
								{item.label}
							</GlassButton>
						))}
					</nav>

					<SearchBarTrigger
						isOpen={search.isMobileOpen}
						onToggle={openMobileSearch}
						className={navbarStyles.iconButton}
					/>

					<GlassButton variant="default" href="/carrito" className={navbarStyles.iconButton}>
						<ShoppingCart className="h-5 w-5 text-white" />
					</GlassButton>

					{/* User menu: hidden on the smallest screens (folded into the
					    hamburger panel instead) so icons never fight for space on
					    a narrow phone. */}
					<div ref={userMenuRef} className="relative hidden sm:block">
						<GlassButton
							variant="default"
							type="button"
							aria-haspopup="menu"
							aria-expanded={isUserOpen}
							onClick={() => setIsUserOpen((current) => !current)}
							className={navbarStyles.iconButton}
						>
							<User className="h-5 w-5 text-white" />
						</GlassButton>

						<div
							className={`${navbarStyles.dropdown} ${
								isUserOpen
									? 'visible translate-y-0 opacity-100 shadow-[0_18px_40px_rgba(11,7,52,0.42)]'
									: 'pointer-events-none invisible -translate-y-2 opacity-0'
							}`}
						>
							<span className="pointer-events-none absolute inset-[1px] rounded-[27px] border border-white/10" />
							<span className="pointer-events-none absolute inset-x-6 top-[2px] h-8 rounded-full bg-white/10 blur-sm" />
							<div className="relative z-10 flex flex-col gap-1">
								{accountLinks.map((item) =>
									item.action === 'signOut' ? (
										<button
											key={item.label}
											type="button"
											onClick={() => void handleSignOut()}
											className={`${navbarStyles.dropdownLink} text-left text-rose-100/90 hover:bg-rose-500/20`}
										>
											{item.label}
										</button>
									) : item.disabled ? (
										<span
											key={item.label}
											className="cursor-default rounded-[20px] px-4 py-3 text-sm font-bold uppercase tracking-[0.1em] text-white/70"
										>
											{item.label}
										</span>
									) : (
										<Link
											key={item.label}
											href={item.href}
											onClick={() => setIsUserOpen(false)}
											className={navbarStyles.dropdownLink}
										>
											{item.label}
										</Link>
									)
								)}
							</div>
						</div>
					</div>

					<GlassButton
						variant="default"
						type="button"
						aria-label="Menú"
						aria-expanded={isMobileMenuOpen}
						onClick={openMobileMenu}
						className={`${navbarStyles.iconButton} md:hidden`}
					>
						{isMobileMenuOpen ? <X className="h-5 w-5 text-white" /> : <Menu className="h-5 w-5 text-white" />}
					</GlassButton>
				</div>
			</div>

			<SearchBar
				mode="mobile"
				isOpen={search.isMobileOpen}
				value={search.value}
				onOpen={search.openDesktop}
				onValueChange={search.setValue}
				onClose={search.closeMobile}
			/>

			{/* Mobile menu panel: Tienda + Nosotros plus the account links,
			    stacked for small/medium screens. */}
			{isMobileMenuOpen && (
				<div className={navbarStyles.mobilePanel}>
					{simpleLinks.map((item) => (
						<Link
							key={item.label}
							href={item.href}
							onClick={() => setIsMobileMenuOpen(false)}
							className={navbarStyles.mobileLink}
						>
							{item.label}
						</Link>
					))}

					<span className={navbarStyles.mobileSectionLabel}>Cuenta</span>
					{accountLinks.map((item) =>
						item.action === 'signOut' ? (
							<button
								key={item.label}
								type="button"
								onClick={() => {
									setIsMobileMenuOpen(false)
									void handleSignOut()
								}}
								className={`${navbarStyles.mobileLink} w-full text-left text-rose-800/90 hover:bg-rose-50`}
							>
								{item.label}
							</button>
						) : item.disabled ? (
							<span
								key={item.label}
								className={`${navbarStyles.mobileLink} cursor-default text-slate-400`}
							>
								{item.label}
							</span>
						) : (
							<Link
								key={item.label}
								href={item.href}
								onClick={() => setIsMobileMenuOpen(false)}
								className={navbarStyles.mobileLink}
							>
								{item.label}
							</Link>
						)
					)}
				</div>
			)}
		</header>
	)
}
