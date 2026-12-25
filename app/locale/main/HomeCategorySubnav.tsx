'use client'

import { useEffect, useState } from 'react'

import StoreCategorySubnav from '@/app/locale/store/components/StoreCategorySubnav'

export default function HomeCategorySubnav({ showTips }: { showTips: boolean }) {
	const [isPastHero, setIsPastHero] = useState(false)

	useEffect(() => {
		const updateVisibility = () => {
			const hero = document.getElementById('about')
			if (!hero) return

			const navbarHeight = Number.parseFloat(
				getComputedStyle(document.documentElement).getPropertyValue('--sobrao-navbar-height')
			) || 0
			setIsPastHero(window.scrollY + navbarHeight >= hero.offsetTop + hero.offsetHeight)
		}

		updateVisibility()
		window.addEventListener('scroll', updateVisibility, { passive: true })
		window.addEventListener('resize', updateVisibility)
		return () => {
			window.removeEventListener('scroll', updateVisibility)
			window.removeEventListener('resize', updateVisibility)
		}
	}, [])

	return <StoreCategorySubnav showTips={showTips} visible={isPastHero} />
}
