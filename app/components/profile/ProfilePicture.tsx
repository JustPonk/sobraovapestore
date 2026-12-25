import Image from 'next/image'
import { Cloud, Flame, Gem, Ghost, Star, Zap, type LucideIcon } from 'lucide-react'

import type { AvatarId, FrameId, Picture } from '@/utils/looks'

import styles from './ProfilePicture.module.css'

const AVATAR_STYLES: Record<AvatarId, { icon: LucideIcon; background: string }> = {
	nube: { icon: Cloud, background: 'linear-gradient(135deg,#8f68ff,#2b1f97)' },
	estrella: { icon: Star, background: 'linear-gradient(135deg,#ff8fb0,#c2184a)' },
	rayo: { icon: Zap, background: 'linear-gradient(135deg,#ffb23e,#c2410c)' },
	llama: { icon: Flame, background: 'linear-gradient(135deg,#ff4f79,#7a1152)' },
	fantasma: { icon: Ghost, background: 'linear-gradient(135deg,#5b52c7,#0e0c33)' },
	diamante: { icon: Gem, background: 'linear-gradient(135deg,#38bdf8,#1f2a9b)' },
}

/** Foto, avatar o inicial del cliente con su marco. Es decorativa: el nombre va al lado. */
export default function ProfilePicture({
	name,
	picture,
	frame,
	size = 44,
}: {
	name: string
	picture: Picture
	frame: FrameId
	size?: number
}) {
	const avatar = picture.kind === 'avatar' ? AVATAR_STYLES[picture.id] : null
	const Icon = avatar?.icon
	return (
		<span aria-hidden="true" className={`${styles.frame} ${styles[frame]}`} style={{ width: size, height: size, padding: frame === 'ninguno' ? 0 : Math.max(4, Math.round(size * 0.08)) }}>
			<span className={styles.picture} style={{ background: avatar?.background, fontSize: size * 0.42 }}>
				{picture.kind === 'foto' ? (
					<Image src={picture.url} alt="" width={size} height={size} unoptimized className="h-full w-full object-cover" />
				) : Icon ? (
					<Icon style={{ width: '52%', height: '52%' }} fill="currentColor" strokeWidth={1.5} />
				) : (
					name.charAt(0)
				)}
			</span>
		</span>
	)
}
