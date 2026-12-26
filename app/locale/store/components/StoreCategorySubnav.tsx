'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Store as StoreIcon } from 'lucide-react'

import type { StoreFilterKey } from '../data'
import { storeFilters } from '../filters'

interface StoreCategorySubnavProps {
	/** Categoría que se está viendo. Sin ella (portada, producto, combo) no se marca ninguna. */
	activeFilter?: StoreFilterKey
	/** Falso mientras no haya artículos de verdad (ver hasPublishedTips). */
	showTips: boolean
	visible?: boolean
	/** Sin borde ni sombra inferior: el contenido de abajo continúa el mismo fondo (hero de promociones). */
	seamless?: boolean
}

function categoryHref(filter: StoreFilterKey): string {
	if (filter === 'tips-sobrao') return '/tips-sobrao'
	if (filter === 'merchandising') return '/merchandising'
	return filter === 'tienda' ? '/tienda' : `/tienda?filter=${filter}`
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
	merchandising: 'Ropa y estilo Sobrao',
	'tips-sobrao': 'Guías para vapear mejor',
}

export default function StoreCategorySubnav({ activeFilter, showTips, visible = true, seamless = false }: StoreCategorySubnavProps) {
	const desktopRowRef = useRef<HTMLDivElement>(null)
	const lineRef = useRef<HTMLSpanElement>(null)
	const mobileRailRef = useRef<HTMLDivElement>(null)
	const mobileRailPauseUntilRef = useRef(0)
	const bubbleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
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
		if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current)
	}, [])

	/** Lleva la línea (computadora) a un enlace o, sin él, a la categoría activa. Si no hay ninguna, se esconde. */
	const moveLine = useCallback((link?: HTMLElement) => {
		const line = lineRef.current
		const target = link ?? desktopRowRef.current?.querySelector<HTMLElement>('[aria-current]')
		if (!line) return
		if (!target) {
			line.style.opacity = '0'
			return
		}
		// Si estaba escondida aparece ya en su sitio, sin cruzar la barra.
		const appears = line.style.opacity !== '1'
		if (appears) line.style.transition = 'none'
		line.style.left = `${target.offsetLeft + 12}px`
		line.style.width = `${Math.max(0, target.offsetWidth - 24)}px`
		if (appears) {
			line.getBoundingClientRect()
			line.style.transition = ''
		}
		line.style.opacity = '1'
	}, [])

	useLayoutEffect(() => {
		const row = desktopRowRef.current
		if (!row) return
		moveLine()
		// Los anchos cambian al cargar la letra o al ajustar la ventana.
		const observer = new ResizeObserver(() => moveLine())
		observer.observe(row)
		return () => observer.disconnect()
	}, [activeFilter, showTips, moveLine])

	const pointAt = (link: HTMLElement, filter: StoreFilterKey) => {
		moveLine(link)
		if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current)
		setExpandedFilter(null)
		bubbleTimerRef.current = setTimeout(() => setExpandedFilter(filter), 400)
	}

	const stopPointing = () => {
		moveLine()
		if (bubbleTimerRef.current) clearTimeout(bubbleTimerRef.current)
		setExpandedFilter(null)
	}

	/** `copy`: repetición del carrusel del celular; no se lee ni recibe el foco del teclado. */
	const renderLink = (filter: (typeof storeFilters)[number], key: string, mobile = false, copy = false) => {
		const isActive = filter.key === activeFilter
		const isPods = filter.key === 'equipos'
		const iconSrc = subnavIconMap[filter.key]
		const salmonIconSrc = subnavSalmonIconMap[filter.key]
		const hasStoreIcon = filter.key === 'tienda'

		return (
			<Link
				key={key}
				href={categoryHref(filter.key)}
				prefetch={false}
				onMouseEnter={mobile ? undefined : (event) => pointAt(event.currentTarget, filter.key)}
				className={`subnav-category-button group inline-flex shrink-0 rounded-md bg-transparent font-bold uppercase text-[#DEDCFF]! focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#DEDCFF] [font-family:var(--font-satoshi)] ${
					mobile
						? 'relative h-9 w-auto items-center justify-center gap-2 px-4 text-base tracking-[0.025em] whitespace-nowrap transition-colors hover:bg-[#DEDCFF]/10'
						: 'relative h-10 w-auto items-center justify-center overflow-visible px-5 text-base transition-colors duration-200 hover:bg-[#DEDCFF]/10'
				}`}
				aria-current={isActive ? 'page' : undefined}
				aria-hidden={copy || undefined}
				tabIndex={copy ? -1 : undefined}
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
								className={`object-contain transition-opacity duration-150 ${isPods ? 'scale-[1.1]' : ''} ${salmonIconSrc ? (isActive ? 'opacity-0' : 'group-hover:opacity-0') : ''}`}
							/>
						) : (
							<StoreIcon className={`h-full w-full scale-[0.68] transition-colors duration-150 group-hover:text-[#FF4F79] ${isActive ? 'text-[#FF4F79]' : 'text-[#DEDCFF]'}`} aria-hidden="true" />
						)}
						{salmonIconSrc ? (
							<Image
								src={salmonIconSrc}
								alt=""
								fill
								sizes="80px"
							className={`object-contain transition-opacity duration-150 ${isActive ? '' : 'opacity-0 group-hover:opacity-100'} ${isPods ? 'scale-[1.1]' : ''}`}
							/>
						) : null}
					</span>
					) : null}
					<span className={`relative ${mobile ? '' : 'flex flex-col items-start'}`}>
						<span className={`origin-left font-bold transition-colors duration-200 group-hover:text-[#FF4F79] [font-family:var(--font-satoshi)] ${isActive ? 'text-[#FF4F79]' : ''}`}>
							{filter.key === 'tienda' ? 'Todo' : filter.label}
						</span>
					</span>
				</span>
				{isActive && mobile ? <span aria-hidden="true" className="absolute inset-x-3 bottom-0 h-[3px] rounded-full bg-[#FF4F79]" /> : null}
			</Link>
		)
	}

	const filters = storeFilters.filter((filter) => showTips || filter.key !== 'tips-sobrao')
	const mobileFilters = [...filters, ...filters, ...filters]

	return (
		<nav
			aria-label="Categorías de la tienda"
			data-tour="categorias"
			className={`fixed inset-x-0 z-[55] bg-[#0E0C33] transition-[opacity,transform] duration-300 ease-out ${
				seamless ? '' : 'border-b border-white/15 shadow-[0_8px_18px_rgba(14,12,51,0.24)]'
			} ${
				visible
					? 'translate-y-0 opacity-100'
					: 'pointer-events-none -translate-y-3 opacity-0'
			}`}
			style={{ top: 'var(--sobrao-navbar-height, 4rem)' }}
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
						{mobileFilters.map((filter, index) => renderLink(filter, `${filter.key}-mobile-${index}`, true, Math.floor(index / filters.length) !== 1))}
					</div>
				</div>

				<div ref={desktopRowRef} onMouseLeave={stopPointing} className="relative hidden min-w-max items-center justify-center gap-3 md:flex">
					{filters.map((filter) => renderLink(filter, filter.key))}
					<span
						ref={lineRef}
						aria-hidden="true"
						style={{ opacity: 0 }}
						className="pointer-events-none absolute -bottom-1.5 h-[3px] rounded-full bg-[#FF4F79] transition-[left,width,opacity] duration-300 ease-out motion-reduce:transition-none"
					>
						<span className="absolute bottom-full left-1/2 h-[6px] w-3 -translate-x-1/2 bg-[#FF4F79] [clip-path:polygon(50%_0,100%_100%,0_100%)]" />
						{expandedFilter ? (
							<span className="subnav-description-bubble absolute left-1/2 top-[calc(100%+6px)] block w-max -translate-x-1/2 rounded-lg bg-[#FF4F79] px-3 py-1.5 text-sm font-bold leading-snug text-[#0E0C33] shadow-[0_8px_16px_rgba(14,12,51,0.22)]">
								<span className="subnav-description-bubble-text">{subnavDescriptions[expandedFilter]}</span>
							</span>
						) : null}
					</span>
				</div>
			</div>
		</nav>
	)
}
