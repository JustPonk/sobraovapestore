import CategorySection from './CategorySection'
import HowToBuy from './HowToBuy'
import ReviewsSection from './ReviewsSection'
import StockSection from './StockSection'
import SobraoMessage from './sobraoMessage'
import PromotionsCarrusel, { type PromoCarouselItem } from './PromotionsCarrusel'
import { getStoreCombos, getStoreProducts, type StoreCombo, type StoreProduct } from '@/app/locale/store/data'

function roundCurrency(value: number) {
        return Math.round(value * 100) / 100
}

function resolveOriginalPrice(item: StoreProduct) {
        const currentPrice = item.variant?.displayPrice ?? 0
        const compareAtPrice = item.compareAtPrice

        if (compareAtPrice && compareAtPrice > currentPrice) {
                return compareAtPrice
        }

        if (!item.promotion || currentPrice <= 0) {
                return currentPrice
        }

        if (item.promotion.discountType === 'percentage') {
                const ratio = 1 - item.promotion.discountValue / 100
                return ratio > 0 ? roundCurrency(currentPrice / ratio) : currentPrice
        }

        return roundCurrency(currentPrice + item.promotion.discountValue)
}

/** Combos activos con stock y ahorro real frente a comprar sus productos por separado. */
function getComboCarouselItems(combos: StoreCombo[]): Array<{ item: PromoCarouselItem; discount: number }> {
	return combos
		.filter((combo) => combo.hasStock && combo.displayPrice > 0 && combo.componentTotal > combo.displayPrice)
		.map((combo) => {
			const discount = combo.componentTotal - combo.displayPrice
			return {
				discount,
				item: {
					id: `combo-${combo.id}`,
					name: combo.name,
					imageSrc: combo.imageUrl,
					originalPrice: combo.componentTotal,
					currentPrice: combo.displayPrice,
					discountBadgeSrc: '/icons/iconpromo-mainpage.png',
					discountLabel: `-${Math.round((discount / combo.componentTotal) * 100)}%`,
					href: `/combo/${encodeURIComponent(combo.slug)}`,
				},
			}
		})
}

/** Productos y combos juntos, de mayor a menor ahorro. */
function getPromotionCarouselItems(products: StoreProduct[], combos: StoreCombo[]): PromoCarouselItem[] {
	return [...getProductCarouselItems(products), ...getComboCarouselItems(combos)]
		.sort((left, right) => right.discount - left.discount)
		.slice(0, 10)
		.map(({ item }) => item)
}

function getProductCarouselItems(products: StoreProduct[]): Array<{ item: PromoCarouselItem; discount: number }> {
        return products
                .filter((item) => item.isPromoted && item.hasStock)
                .map((item) => {
                        const currentPrice = item.variant?.displayPrice ?? 0
                        const originalPrice = resolveOriginalPrice(item)
                        const hasRealPromotion =
                                currentPrice > 0 &&
                                originalPrice > currentPrice &&
                                Boolean(item.promotionLabel)

                        return {
                                item,
                                currentPrice,
                                originalPrice,
                                hasRealPromotion,
                        }
                })
                .filter(({ hasRealPromotion }) => hasRealPromotion)
                .map(({ item, currentPrice, originalPrice }) => ({
                        discount: originalPrice - currentPrice,
                        item: {
                                id: item.id,
                                name: [item.brandName, item.name].filter(Boolean).join(' '),
                                imageSrc: item.imageSrc,
                                originalPrice,
                                currentPrice,
                                discountBadgeSrc: '/icons/iconpromo-mainpage.png',
                                discountLabel: item.promotionLabel || undefined,
                                href: `/producto/${encodeURIComponent(item.slug)}`,
                        },
                }))
}

export default async function Content() {
	const [products, combos] = await Promise.all([getStoreProducts().catch(() => []), getStoreCombos().catch(() => [])])
	const promotionItems = getPromotionCarouselItems(products, combos)
		const promotionStructuredData = {
			'@context': 'https://schema.org',
			'@type': 'ItemList',
			name: 'Promociones de Sobrao Vape Store',
			itemListElement: promotionItems.map((item, index) => ({
				'@type': 'ListItem',
				position: index + 1,
				item: {
					'@type': 'Product',
					name: item.name,
					image: item.imageSrc,
					offers: {
						'@type': 'Offer',
						price: item.currentPrice,
						priceCurrency: 'PEN',
						url: `https://sobraostore.com${item.href}`,
						availability: 'https://schema.org/InStock',
					},
				},
			})),
		}

	return (
		<div className="w-full overflow-x-hidden bg-cover bg-center bg-no-repeat">
			{promotionItems.length ? (
				<script
					type="application/ld+json"
					dangerouslySetInnerHTML={{ __html: JSON.stringify(promotionStructuredData).replace(/</g, '\\u003c') }}
				/>
			) : null}
			<CategorySection products={products} combos={combos} />
			{promotionItems.length ? <PromotionsCarrusel items={promotionItems} /> : null}
			<StockSection products={products} />
			<HowToBuy />
			<ReviewsSection />
			<SobraoMessage />
		</div>
	)
}
