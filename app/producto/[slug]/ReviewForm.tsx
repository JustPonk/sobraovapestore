'use client'

import { startTransition, useActionState, useState, useTransition } from 'react'
import { Star } from 'lucide-react'

import { MAX_COMMENT } from '@/utils/reviews'

import { deleteReview, saveReview, type ReviewState } from './reviewActions'
import type { OwnReview } from './reviewsData'

const WORDS = ['', 'Malo', 'Regular', 'Bueno', 'Muy bueno', 'Excelente']

export default function ReviewForm({ productId, own }: { productId: string; own: OwnReview | null }) {
	const [editing, setEditing] = useState(!own)
	const [rating, setRating] = useState(own?.rating ?? 0)
	const [hovered, setHovered] = useState(0)
	const [comment, setComment] = useState(own?.comment ?? '')
	const [removed, setRemoved] = useState<ReviewState | null>(null)
	const [deleting, startDelete] = useTransition()
	const [saved, action, saving] = useActionState(async (prev: ReviewState | null, formData: FormData) => {
		setRemoved(null)
		const result = await saveReview(prev, formData)
		if (result.ok) setEditing(false)
		return result
	}, null)
	const state = removed ?? saved
	const shown = hovered || rating

	const status = state ? (
		<p role="status" className={`text-sm font-semibold ${state.ok ? 'text-emerald-800' : 'text-rose-700'}`}>
			{state.message}
		</p>
	) : null

	if (!editing) {
		return (
			<div className="space-y-3">
				{status}
				{own && !own.visible ? (
					<p className="text-sm text-slate-600">El equipo ocultó tu reseña, así que no se ve en la tienda.</p>
				) : null}
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={() => setEditing(true)}
						className="min-h-11 rounded-xl border border-indigo-200 bg-white px-4 text-sm font-bold text-[#1f2a9b] transition hover:border-[#1f2a9b]"
					>
						Editar mi reseña
					</button>
					{own?.visible ? (
						<button
							type="button"
							disabled={deleting}
							onClick={() => {
								if (!window.confirm('¿Borrar tu reseña de este producto?')) return
								startDelete(async () => {
									const result = await deleteReview(productId)
									setRemoved(result)
									if (!result.ok) return
									setRating(0)
									setComment('')
									setEditing(true)
								})
							}}
							className="min-h-11 rounded-xl px-4 text-sm font-bold text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
						>
							{deleting ? 'Borrando…' : 'Borrar'}
						</button>
					) : null}
				</div>
			</div>
		)
	}

	return (
		<form
			onSubmit={(e) => {
				// Con action={…} React vacía el formulario aunque falle el guardado.
				e.preventDefault()
				const formData = new FormData(e.currentTarget)
				startTransition(() => action(formData))
			}}
			className="space-y-4"
		>
			<input type="hidden" name="product_id" value={productId} />
			<fieldset>
				<legend className="text-sm font-bold text-slate-900">¿Qué te pareció?</legend>
				<div className="mt-1 flex flex-wrap items-center gap-x-3">
					<div className="-ml-1.5 flex" onPointerLeave={() => setHovered(0)}>
						{[1, 2, 3, 4, 5].map((value) => (
							<label
								key={value}
								onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(value)}
								className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl has-focus-visible:ring-2 has-focus-visible:ring-[#1f2a9b]"
							>
								<input
									type="radio"
									name="rating"
									value={value}
									checked={rating === value}
									onChange={() => setRating(value)}
									required
									className="sr-only"
								/>
								<span className="sr-only">
									{value} {value === 1 ? 'estrella' : 'estrellas'}: {WORDS[value]}
								</span>
								<Star
									className={`h-8 w-8 transition-colors ${value <= shown ? 'text-[#1f2a9b]' : 'text-[#c9c0ff]'}`}
									fill="currentColor"
									aria-hidden="true"
								/>
							</label>
						))}
					</div>
					<span className="text-sm font-semibold text-slate-700" aria-hidden="true">
						{WORDS[shown]}
					</span>
				</div>
			</fieldset>
			<div>
				<label htmlFor="review-comment" className="text-sm font-bold text-slate-900">
					Comentario <span className="font-medium text-slate-500">(opcional)</span>
				</label>
				<textarea
					id="review-comment"
					name="comment"
					value={comment}
					onChange={(e) => setComment(e.target.value)}
					maxLength={MAX_COMMENT}
					rows={3}
					placeholder="Cuenta cómo es el sabor, cuánto dura o cómo llegó."
					className="mt-1.5 w-full rounded-2xl border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-[#1f2a9b] focus:ring-4 focus:ring-[#1f2a9b]/10"
				/>
				{comment.length > MAX_COMMENT - 100 ? (
					<p className="text-right text-xs text-slate-600">Te quedan {MAX_COMMENT - comment.length} letras</p>
				) : null}
			</div>
			{status}
			<div className="flex flex-wrap gap-2">
				<button
					type="submit"
					disabled={saving || !rating}
					className="min-h-12 rounded-2xl bg-[#1f2a9b] px-6 text-sm font-black text-white transition hover:bg-[#18217d] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-600"
				>
					{saving ? 'Guardando…' : own ? 'Guardar cambios' : 'Publicar'}
				</button>
				{own ? (
					<button type="button" onClick={() => setEditing(false)} className="min-h-12 rounded-2xl px-5 text-sm font-bold text-slate-700 hover:bg-indigo-50">
						Cancelar
					</button>
				) : null}
			</div>
		</form>
	)
}
