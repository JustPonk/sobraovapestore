import Link from 'next/link'

import BuyerTitleBadge from '@/app/components/reviews/BuyerTitleBadge'
import RatingStars from '@/app/components/reviews/RatingStars'
import { createClient } from '@/utils/supabase/server'

import ReviewForm from './ReviewForm'
import { getOwnReview, getProductReviews, hasReceivedProduct } from './reviewsData'

const DATE = new Intl.DateTimeFormat('es-PE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' })

async function loadReviews(productId: string) {
	const supabase = await createClient()
	const { data } = await supabase.auth.getUser()
	const userId = data.user?.id ?? null
	const [reviews, canReview, own] = await Promise.all([
		getProductReviews(productId, userId),
		userId ? hasReceivedProduct(userId, productId) : false,
		userId ? getOwnReview(userId, productId) : null,
	])
	return { signedIn: Boolean(userId), reviews, canReview, own }
}

export default async function ProductReviews({ productId, rating, count }: { productId: string; rating: number; count: number }) {
	// Un fallo aquí no debe impedir comprar: la página sigue sin las opiniones.
	const data = await loadReviews(productId).catch((error) => {
		console.error('[ProductReviews]', error)
		return null
	})
	if (!data) return null
	const { signedIn, reviews, canReview, own } = data

	return (
		<section id="opiniones" aria-labelledby="opiniones-titulo" className="mx-auto w-full max-w-7xl scroll-mt-36 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
			<div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:gap-14">
				<div className="space-y-6">
					<div>
						<h2 id="opiniones-titulo" className="text-3xl font-black uppercase leading-none text-[#1f2a9b] sm:text-4xl">
							Opiniones
						</h2>
						{count ? (
							<div className="mt-4 flex items-center gap-4">
								<span className="text-5xl font-black leading-none text-[#1f2a9b]">{rating.toFixed(1)}</span>
								<div>
									<RatingStars rating={rating} />
									<p className="mt-1 text-sm text-slate-600">
										{count} {count === 1 ? 'calificación' : 'calificaciones'}
									</p>
								</div>
							</div>
						) : null}
						<p className="mt-3 text-sm leading-6 text-slate-600">Solo opinan personas que compraron este producto y ya lo recibieron.</p>
					</div>

					{canReview || own ? (
						<ReviewForm productId={productId} own={own} />
					) : signedIn ? null : (
						<p className="text-sm leading-6 text-slate-700">
							¿Ya lo compraste?{' '}
							<Link href="/iniciar-sesion" className="font-bold text-[#1f2a9b] underline underline-offset-4">
								Inicia sesión
							</Link>{' '}
							para calificarlo.
						</p>
					)}
				</div>

				{reviews.length ? (
					<ul className="divide-y divide-indigo-100 self-start rounded-[1.8rem] border border-indigo-100 bg-white px-5 sm:px-7">
						{reviews.map((review) => (
							<li key={review.id} className="flex gap-3.5 py-5 sm:gap-4 sm:py-6">
								<span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#dcd5ff] text-lg font-black text-[#1f2a9b]">
									{review.name.charAt(0)}
								</span>
								<div className="min-w-0 flex-1">
									<div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
										<p className="break-words text-base font-bold text-slate-900">{review.name}</p>
										<BuyerTitleBadge title={review.title} />
										{review.isMine ? <span className="text-xs font-semibold text-slate-600">Tu reseña</span> : null}
									</div>
									<div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
										<RatingStars rating={review.rating} className="h-4 w-4" />
										<time dateTime={review.createdAt} className="text-xs text-slate-600">
											{DATE.format(new Date(review.createdAt))}
										</time>
									</div>
									{review.comment ? (
										<p className="mt-2.5 whitespace-pre-line text-[0.95rem] leading-7 text-slate-700 [overflow-wrap:anywhere]">{review.comment}</p>
									) : null}
								</div>
							</li>
						))}
					</ul>
				) : (
					<div className="grid place-items-center self-start rounded-[1.8rem] border border-dashed border-indigo-200 bg-white/70 px-6 py-12 text-center">
						<p className="text-base font-bold text-slate-900">Todavía no tiene calificaciones</p>
						<p className="mt-1 text-sm text-slate-600">{canReview ? 'La tuya sería la primera.' : 'La primera será de alguien que ya lo probó.'}</p>
					</div>
				)}
			</div>
		</section>
	)
}
