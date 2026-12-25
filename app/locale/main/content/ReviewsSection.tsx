import Link from 'next/link'

import RatingStars from '@/app/components/reviews/RatingStars'
import { publicName } from '@/utils/reviews'
import { createAdminClient } from '@/utils/supabase/admin'

/** Con menos opiniones escritas la sección no aparece. */
const MIN_REVIEWS = 3
const MAX_REVIEWS = 6

interface HomeReviewRow {
	id: string
	rating: number
	comment: string
	profile: { full_name: string | null } | null
	product: { name: string; slug: string; is_active: boolean }
}

/** Las últimas opiniones reales con comentario, buenas o malas. */
async function getHomeReviews(): Promise<HomeReviewRow[]> {
	const { data, error } = await createAdminClient()
		.from('product_reviews')
		.select('id, rating, comment, profile:profiles(full_name), product:products!inner(name, slug, is_active)')
		.eq('is_approved', true)
		.eq('product.is_active', true)
		.not('comment', 'is', null)
		.order('created_at', { ascending: false })
		.limit(MAX_REVIEWS)
	if (error) {
		console.error('[getHomeReviews] error:', error.message)
		return []
	}
	return data as unknown as HomeReviewRow[]
}

export default async function ReviewsSection() {
	const reviews = await getHomeReviews()
	if (reviews.length < MIN_REVIEWS) return null

	return (
		<section id="clients" aria-labelledby="opiniones-portada" className="mx-auto w-full max-w-[80rem] px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
			<h2 id="opiniones-portada" className="pb-6 text-center text-4xl uppercase leading-none text-[#1f2a9b] sm:text-5xl lg:pb-9 lg:text-6xl">
				Lo que dicen nuestros clientes
			</h2>
			<ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
				{reviews.map((review) => (
					<li key={review.id} className="flex flex-col gap-3 rounded-2xl border border-[#1f2a9b]/15 bg-white p-5">
						<RatingStars rating={review.rating} />
						<p className="line-clamp-5 whitespace-pre-line leading-relaxed text-slate-700 [overflow-wrap:anywhere]">{review.comment}</p>
						<p className="mt-auto text-sm text-slate-600">
							<strong className="text-slate-900">{publicName(review.profile?.full_name)}</strong> compró{' '}
							<Link href={`/producto/${encodeURIComponent(review.product.slug)}`} className="font-bold text-[#1f2a9b]! underline! underline-offset-4">
								{review.product.name}
							</Link>
						</p>
					</li>
				))}
			</ul>
		</section>
	)
}
