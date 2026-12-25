import { Star } from 'lucide-react'

/** Estrellas de solo lectura; admite promedios como 4.3. */
export default function RatingStars({ rating, className = 'h-5 w-5' }: { rating: number; className?: string }) {
	return (
		<span className="inline-flex items-center gap-0.5" role="img" aria-label={`${Number(rating.toFixed(1))} de 5 estrellas`}>
			{Array.from({ length: 5 }, (_, index) => (
				<span key={index} className="relative inline-flex">
					<Star className={`${className} text-[#c9c0ff]`} fill="currentColor" aria-hidden="true" />
					<span className="absolute inset-0 overflow-hidden" style={{ width: `${Math.max(0, Math.min(1, rating - index)) * 100}%` }}>
						<Star className={`${className} max-w-none text-[#1f2a9b]`} fill="currentColor" aria-hidden="true" />
					</span>
				</span>
			))}
		</span>
	)
}
