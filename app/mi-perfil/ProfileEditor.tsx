'use client'

import { useRef, useState, useTransition } from 'react'
import { Camera, Check, Lock, Trash2 } from 'lucide-react'

import ProfilePicture from '@/app/components/profile/ProfilePicture'
import BuyerTitleBadge from '@/app/components/reviews/BuyerTitleBadge'
import { AVATARS, AVATAR_AMOUNT, FRAMES, PHOTO_AMOUNT, type Look, type Picture } from '@/utils/looks'
import { BUYER_TITLES } from '@/utils/reviews'

import { chooseLook, deletePhoto, uploadPhoto, type LookState } from './actions'

type Props = Look & { name: string; spent: number; photoUrl: string | null }

/** Recorta al centro y reduce la foto en el celular, para no subir varios MB. */
async function squarePhoto(file: File): Promise<Blob> {
	const bitmap = await createImageBitmap(file)
	const side = Math.min(bitmap.width, bitmap.height)
	const size = Math.min(640, side)
	const canvas = document.createElement('canvas')
	canvas.width = canvas.height = size
	const context = canvas.getContext('2d')
	if (!context) throw new Error('canvas')
	context.fillStyle = '#fff'
	context.fillRect(0, 0, size, size)
	context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
	bitmap.close()
	return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('blob'))), 'image/jpeg', 0.88))
}

function Option({
	label,
	from,
	spent,
	selected,
	disabled,
	onClick,
	children,
}: {
	label: string
	from: number
	spent: number
	selected: boolean
	disabled: boolean
	onClick: () => void
	children: React.ReactNode
}) {
	const locked = spent < from
	return (
		<button
			type="button"
			aria-pressed={selected}
			disabled={locked || disabled}
			onClick={onClick}
			className={`relative flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl border-2 px-2 py-3 text-center transition ${
				selected ? 'border-[#2b1f97] bg-[#f5f3ff]' : 'border-[#e6e2ff] bg-white enabled:hover:border-[#8f68ff]'
			}`}
		>
			<span className={locked ? 'opacity-35 grayscale' : ''}>{children}</span>
			<span className="text-xs font-bold! text-slate-800">{label}</span>
			{locked ? (
				<span className="inline-flex items-center gap-1 text-xs text-slate-600">
					<Lock className="h-3 w-3" aria-hidden="true" />A los S/ {from}
				</span>
			) : null}
			{selected ? (
				<span className="absolute -right-2 -top-2 grid h-5 w-5 place-items-center rounded-full bg-[#2b1f97] text-white">
					<Check className="h-3 w-3" aria-hidden="true" />
				</span>
			) : null}
		</button>
	)
}

const H2 = 'text-lg font-black uppercase tracking-[0.02em] text-[#1f2a9b]'

export default function ProfileEditor({ name, spent, title, frame, picture, photoUrl }: Props) {
	const [pending, start] = useTransition()
	const [state, setState] = useState<LookState | null>(null)
	const input = useRef<HTMLInputElement>(null)
	const photoLocked = spent < PHOTO_AMOUNT
	const current = picture.kind === 'avatar' ? picture.id : picture.kind

	const run = (action: () => Promise<LookState>) =>
		start(async () => setState(await action().catch(() => ({ ok: false, message: 'No se pudo guardar. Revisa tu conexión.' }))))

	function onPhoto(event: React.ChangeEvent<HTMLInputElement>) {
		const file = event.target.files?.[0]
		event.target.value = ''
		if (!file) return
		run(async () => {
			const blob = await squarePhoto(file).catch(() => null)
			if (!blob) return { ok: false, message: 'No pudimos leer esa foto. Prueba con otra en JPG o PNG.' }
			const formData = new FormData()
			formData.set('photo', blob, 'foto.jpg')
			return uploadPhoto(formData)
		})
	}

	const pictures: Array<{ id: string; label: string; from: number; picture: Picture }> = [
		{ id: 'inicial', label: 'Mi inicial', from: 0, picture: { kind: 'inicial' } },
		...(photoUrl ? [{ id: 'foto', label: 'Mi foto', from: PHOTO_AMOUNT, picture: { kind: 'foto' as const, url: photoUrl } }] : []),
		...AVATARS.map((item) => ({ id: item.id, label: item.label, from: AVATAR_AMOUNT, picture: { kind: 'avatar' as const, id: item.id } })),
	]

	return (
		<div className="mt-6 space-y-7" aria-busy={pending}>
			<div>
			<div className="flex items-center gap-4 rounded-[1.8rem] border border-indigo-100 bg-white p-5 sm:gap-6 sm:p-7">
				<ProfilePicture name={name} picture={picture} frame={frame} size={88} />
				<div className="min-w-0">
					<p className="break-words text-xl font-bold text-slate-900">{name}</p>
					<div className="mt-2">
						<BuyerTitleBadge title={title} />
					</div>
				</div>
			</div>
			<p role="status" className={`mt-2 min-h-5 text-sm font-semibold ${state && !state.ok ? 'text-rose-700' : 'text-slate-600'}`}>
				{pending ? 'Guardando…' : state?.message}
			</p>
			</div>

			<section aria-labelledby="perfil-titulo">
				<h2 id="perfil-titulo" className={H2}>Título</h2>
				<p className="mt-1 text-sm text-slate-600">Cuando desbloqueas uno nuevo, se pone solo. Después puedes cambiarlo.</p>
				<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
					{BUYER_TITLES.map((item) => (
						<Option key={item.id} label={item.motto} from={item.from} spent={spent} selected={item.id === title.id} disabled={pending} onClick={() => run(() => chooseLook('title', item.id))}>
							<BuyerTitleBadge title={item} />
						</Option>
					))}
				</div>
			</section>

			<section aria-labelledby="perfil-foto">
				<h2 id="perfil-foto" className={H2}>Foto o avatar</h2>
				<div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8">
					{pictures.map((item) => (
						<Option key={item.id} label={item.label} from={item.from} spent={spent} selected={item.id === current} disabled={pending} onClick={() => run(() => chooseLook('picture', item.id))}>
							<ProfilePicture name={name} picture={item.picture} frame="ninguno" size={48} />
						</Option>
					))}
				</div>
				<div className="mt-4 flex flex-wrap items-center gap-3">
					<input ref={input} type="file" accept="image/*" className="hidden" onChange={onPhoto} aria-label="Elegir foto de perfil" />
					<button
						type="button"
						disabled={photoLocked || pending}
						onClick={() => input.current?.click()}
						className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#2b1f97] px-4 text-sm font-bold! text-white transition enabled:hover:bg-[#1f2a9b] disabled:bg-slate-200 disabled:text-slate-600"
					>
						{photoLocked ? <Lock className="h-4 w-4" aria-hidden="true" /> : <Camera className="h-4 w-4" aria-hidden="true" />}
						{photoLocked ? `Tu propia foto, a los S/ ${PHOTO_AMOUNT}` : photoUrl ? 'Cambiar mi foto' : 'Subir mi foto'}
					</button>
					{photoUrl ? (
						<button
							type="button"
							disabled={pending}
							onClick={() => run(deletePhoto)}
							className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold! text-rose-700 transition hover:bg-rose-50"
						>
							<Trash2 className="h-4 w-4" aria-hidden="true" />
							Borrar mi foto
						</button>
					) : null}
				</div>
				<p className="mt-2 text-sm text-slate-600">Tu foto será pública. Sube solo una tuya; podemos quitarla si es ofensiva o muestra a otra persona.</p>
			</section>

			<section aria-labelledby="perfil-marco">
				<h2 id="perfil-marco" className={H2}>Marco</h2>
				<div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
					{FRAMES.map((item) => (
						<Option key={item.id} label={item.label} from={item.from} spent={spent} selected={item.id === frame} disabled={pending} onClick={() => run(() => chooseLook('frame', item.id))}>
							<ProfilePicture name={name} picture={picture} frame={item.id} size={56} />
						</Option>
					))}
				</div>
			</section>
		</div>
	)
}
