'use client'

import { usePathname, useRouter } from 'next/navigation'
import Image from 'next/image'
import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'
import { ChevronUp, Store as StoreIcon } from 'lucide-react'

import type { StoreFilterKey } from '../data'
import { storeFilters } from '../filters'

interface StoreCategorySubnavProps {
	activeFilter: StoreFilterKey
	visible?: boolean
	/** Sin borde ni sombra inferior: el contenido de abajo continúa el mismo fondo (hero de promociones). */
	seamless?: boolean
}

const subnavIconMap: Partial<Record<StoreFilterKey, string>> = {
	promociones: '/icons/sub-nav-icons/icon-promociones.png',
	desechables: '/icons/sub-nav-icons/icon-desechables.png',
	equipos: '/icons/sub-nav-icons/icon-equipos-pods.png',
	recargables: '/icons/sub-nav-icons/icon-dispositivos.png',
	merchandising: '/icons/sub-nav-icons/icon-merchandising.png',
	'tips-sobrao': '/icons/sub-nav-icons/icon-tips-sobrao.png',
}

const subnavSalmonIconMap: Partial<Record<StoreFilterKey, string>> = {
	promociones: '/icons/sub-nav-icons/icon-promociones-salmon%20(1).png',
	desechables: '/icons/sub-nav-icons/icon-desechables-salmon.png',
	equipos: '/icons/sub-nav-icons/icon-pods-salmon.png',
	recargables: '/icons/sub-nav-icons/icon-dispositivos-salmon.png',
	merchandising: '/icons/sub-nav-icons/icon-merchandising-salmon.png',
	'tips-sobrao': '/icons/sub-nav-icons/icon-tips-salmon.png',
}

const subnavDescriptions: Record<StoreFilterKey, string> = {
	tienda: 'Todo nuestro cat\u00e1logo',
	promociones: 'Ofertas especiales del momento',
	desechables: 'Listos para disfrutar',
	equipos: 'Pods compactos para tu día',
	recargables: 'Vapes recargables',
	merchandising: 'Accesorios y estilo Sobrao',
	'tips-sobrao': 'Guías para vapear mejor',
}

export default function StoreCategorySubnav({ activeFilter, visible = true, seamless = false }: StoreCategorySubnavProps) {
	const pathname = usePathname()
	const router = useRouter()
	const subnavRef = useRef<HTMLElement>(null)
	const mobileRailRef = useRef<HTMLDivElement>(null)
	const mobileRailPauseUntilRef = useRef(0)
	const accordionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
	const [arrowX, setArrowX] = useState<number | null>(null)
	const [arrowIsFloating, setArrowIsFloating] = useState(false)
	const [expandedFilter, setExpandedFilter] = useState<StoreFilterKey | null>(null)

	useEffect(() => {
		if (!window.matchMedia('(max-width: 767px)').matches) return

		const rail = mobileRailRef.current
		if (!rail) return

		let frame = 0
		let previousTime = performance.now()

		const start = () => {
			rail.scrollLeft = rail.scrollWidth / 3
			previousTime = performance.now()

			const animate = (time: number) => {
				const segmentWidth = rail.scrollWidth / 3
				const elapsed = time - previousTime
				previousTime = time

				if (segmentWidth > 0 && Date.now() >= mobileRailPauseUntilRef.current) {
					rail.scrollLeft += elapsed * 0.04
					if (rail.scrollLeft >= segmentWidth * 2) rail.scrollLeft -= segmentWidth
				}

				frame = window.requestAnimationFrame(animate)
			}

			frame = window.requestAnimationFrame(animate)
		}

		frame = window.requestAnimationFrame(start)
		return () => window.cancelAnimationFrame(frame)
	}, [])

	useEffect(() => () => {
		if (accordionTimerRef.current) clearTimeout(accordionTimerRef.current)
	}, [])

	const placeArrowAtCategory = (event: ReactMouseEvent<HTMLButtonElement>, mobile: boolean) => {
		if (mobile || !subnavRef.current) return
		const navBounds = subnavRef.current.getBoundingClientRect()
		const buttonBounds = event.currentTarget.getBoundingClientRect()
		const nextX = buttonBounds.left - navBounds.left + buttonBounds.width / 2
		const isFirstPosition = arrowX === null
		setArrowIsFloating(isFirstPosition)
		setArrowX(nextX)
	}

	const handleCategoryMouseEnter = (
		event: ReactMouseEvent<HTMLButtonElement>,
		filter: StoreFilterKey,
		mobile: boolean
	) => {
		placeArrowAtCategory(event, mobile)
		if (mobile) return
		if (accordionTimerRef.current) clearTimeout(accordionTimerRef.current)
		accordionTimerRef.current = setTimeout(() => setExpandedFilter(filter), 2000)
	}

	const handleCategoryMouseLeave = (mobile: boolean) => {
		if (mobile) return
		if (accordionTimerRef.current) clearTimeout(accordionTimerRef.current)
		setExpandedFilter(null)
	}

	const handleFilterChange = (filter: StoreFilterKey) => {
		if (filter === 'tips-sobrao') {
			router.push('/tips-sobrao')
			return
		}
		const isStoreRoute = pathname === '/tienda'
		const params = new URLSearchParams(isStoreRoute ? window.location.search : '')
		params.set('filter', filter)
		router.replace(`/tienda?${params.toString()}`, { scroll: false })
	}

	const renderButton = (filter: (typeof storeFilters)[number], key: string, mobile = false) => {
		const isActive = filter.key === activeFilter
		const isPods = filter.key === 'equipos'
		const iconSrc = subnavIconMap[filter.key]
		const salmonIconSrc = subnavSalmonIconMap[filter.key]
		const hasStoreIcon = filter.key === 'tienda'

		return (
			<button
				key={key}
				type="button"
				onMouseEnter={(event) => handleCategoryMouseEnter(event, filter.key, mobile)}
				onMouseLeave={() => handleCategoryMouseLeave(mobile)}
				onClick={() => handleFilterChange(filter.key)}
				className={`subnav-category-button group inline-flex shrink-0 rounded-md bg-transparent font-bold uppercase text-[#DEDCFF] [font-family:var(--font-satoshi)] ${
					mobile
						? 'h-9 w-auto items-center justify-center gap-2 px-4 text-[0.7rem] tracking-[0.025em] whitespace-nowrap transition-colors hover:bg-[#DEDCFF]/10'
						: 'relative h-10 w-auto items-center justify-center overflow-visible px-5 text-[0.72rem] transition-colors duration-200 hover:bg-[#DEDCFF]/10'
				}`}
				aria-pressed={isActive}
			>
					<span className="relative z-10 inline-flex items-center justify-center gap-1">
					{iconSrc || hasStoreIcon ? (
					<span className={`relative shrink-0 transition-transform duration-200 group-hover:scale-110 ${isPods ? 'overflow-hidden' : ''} ${mobile ? 'h-6 w-6' : 'h-8 w-8'}`}>
						{iconSrc ? (
							<Image
								src={iconSrc}
								alt=""
								fill
								sizes="(max-width: 767px) 24px, 80px"
								className={`object-contain transition-opacity duration-150 ${isPods ? 'scale-[1.1]' : ''} ${salmonIconSrc ? 'group-hover:opacity-0' : ''}`}
							/>
						) : (
							<StoreIcon className="h-full w-full scale-[0.68] text-[#DEDCFF] transition-colors duration-150 group-hover:text-[#FF4F79]" aria-hidden="true" />
						)}
						{salmonIconSrc ? (
							<Image
								src={salmonIconSrc}
								alt=""
								fill
								sizes="80px"
							className={`object-contain opacity-0 transition-opacity duration-150 group-hover:opacity-100 ${isPods ? 'scale-[1.1]' : ''}`}
							/>
						) : null}
					</span>
					) : null}
					<span className={`relative ${mobile ? '' : 'flex flex-col items-start'}`}>
						<span className="origin-left font-bold transition-colors duration-200 group-hover:text-[#FF4F79] [font-family:var(--font-satoshi)]">
							{filter.label}
						</span>
					</span>
				</span>
			</button>
		)
	}

	const mobileFilters = [...storeFilters, ...storeFilters, ...storeFilters]

	return (
		<nav
			aria-label="Categorías de la tienda"
			ref={subnavRef}
			className={`fixed inset-x-0 z-[55] bg-[#0E0C33] transition-[opacity,transform] duration-300 ease-out ${
				seamless ? '' : 'border-b border-white/15 shadow-[0_8px_18px_rgba(14,12,51,0.24)]'
			} ${
				visible
					? 'translate-y-0 opacity-100'
					: 'pointer-events-none -translate-y-3 opacity-0'
			}`}
			style={{ top: 'var(--sobrao-navbar-height, 4rem)' }}
			onMouseLeave={() => {
				setArrowX(null)
				setArrowIsFloating(false)
				if (accordionTimerRef.current) clearTimeout(accordionTimerRef.current)
				setExpandedFilter(null)
			}}
		>
			<div className="mx-auto w-full max-w-[1920px] px-3 py-1 md:px-6 md:py-1.5 lg:px-8 xl:px-10">
				<div
					ref={mobileRailRef}
					onPointerDown={() => {
						mobileRailPauseUntilRef.current = Date.now() + 2500
					}}
					onTouchStart={() => {
						mobileRailPauseUntilRef.current = Date.now() + 2500
					}}
					onTouchEnd={() => {
						mobileRailPauseUntilRef.current = Date.now() + 2500
					}}
					className="relative left-1/2 w-screen -translate-x-1/2 touch-pan-x overflow-x-auto overflow-y-hidden [scrollbar-width:none] md:hidden [&::-webkit-scrollbar]:hidden"
				>
					<div className="flex w-max gap-3">
						{mobileFilters.map((filter, index) => renderButton(filter, `${filter.key}-mobile-${index}`, true))}
					</div>
				</div>

				<div className="hidden min-w-max items-center justify-center gap-3 md:flex">
					{storeFilters.map((filter) => renderButton(filter, filter.key))}
				</div>
			</div>
			{arrowX !== null ? (
				<span
					aria-hidden="true"
					style={{ left: `${arrowX}px` }}
					onTransitionEnd={(event) => {
						if (event.propertyName === 'left') setArrowIsFloating(true)
					}}
					className="pointer-events-none absolute bottom-[-52px] hidden -translate-x-1/2 text-[#FF4F79] transition-[left] duration-500 ease-out md:block"
				>
					<span className={arrowIsFloating ? 'relative block subnav-category-arrow-float' : 'relative block'}>
						<ChevronUp className="h-14 w-14 drop-shadow-[0_3px_5px_rgba(14,12,51,0.22)]" strokeWidth={4.5} />
						{expandedFilter ? (
							<span className="subnav-description-bubble absolute left-1/2 top-[calc(100%-1.25rem)] z-20 block w-56 -translate-x-1/2 rounded-lg bg-[#FF4F79] px-4 py-3 text-center text-[0.88rem] font-bold normal-case leading-snug tracking-normal text-[#0E0C33] shadow-[0_12px_22px_rgba(14,12,51,0.25)] [font-family:var(--font-satoshi)]">
								<span className="subnav-description-bubble-text">{subnavDescriptions[expandedFilter]}</span>
							</span>
						) : null}
					</span>
				</span>
			) : null}
		</nav>
	)
}
