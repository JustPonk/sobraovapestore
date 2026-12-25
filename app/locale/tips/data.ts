import 'server-only'

import { isPlaceholder } from '@/utils/seo'
import { createAdminClient } from '@/utils/supabase/admin'

export type TipArticleBlock = { heading: string; body: string }
export type TipArticle = {
	id: string
	title: string
	slug: string
	excerpt: string
	coverImageUrl: string | null
	content: TipArticleBlock[]
	publishedAt: string | null
	updatedAt: string | null
	isDraft: boolean
	readingMinutes: number
}

const COLUMNS = 'id,title,slug,excerpt,cover_image_url,content,status,published_at,updated_at'

/** En tu computadora también se ven los borradores, para revisarlos antes de publicar. En la web, nunca. */
const SHOW_DRAFTS = process.env.NODE_ENV === 'development'

const text = (value: unknown) => (typeof value === 'string' ? value : '')

function toArticle(row: Record<string, unknown>): TipArticle {
	const content = (Array.isArray(row.content) ? row.content : [])
		.map((item) => ({ heading: text(item?.heading), body: text(item?.body) }))
		.filter((item) => item.heading || item.body)
	const words = content.reduce((sum, block) => sum + block.body.split(/\s+/).length, 0)
	return {
		id: String(row.id),
		title: text(row.title),
		slug: text(row.slug),
		excerpt: text(row.excerpt),
		coverImageUrl: text(row.cover_image_url) || null,
		content,
		publishedAt: text(row.published_at) || null,
		updatedAt: text(row.updated_at) || null,
		isDraft: row.status !== 'published',
		readingMinutes: Math.max(1, Math.round(words / 200)),
	}
}

function visibleTips() {
	const query = createAdminClient().from('tips_articles').select(COLUMNS)
	return SHOW_DRAFTS ? query : query.eq('status', 'published').lte('published_at', new Date().toISOString())
}

/** Artículos visibles, del más nuevo al más antiguo, sin los de relleno. */
export async function getPublishedTips(): Promise<TipArticle[]> {
	const { data, error } = await visibleTips()
		.order('published_at', { ascending: false, nullsFirst: true })
		.order('created_at', { ascending: false })
	if (error) throw new Error(error.message)
	return (data ?? []).map(toArticle).filter((tip) => !isPlaceholder(tip.title, tip.excerpt))
}

/** Si hay algún artículo de verdad. Si falla la consulta, no se muestra la sección. */
export async function hasPublishedTips(): Promise<boolean> {
	return (await getPublishedTips().catch(() => [])).length > 0
}

export async function getPublishedTip(slug: string): Promise<TipArticle | null> {
	const { data, error } = await visibleTips().eq('slug', slug).maybeSingle()
	if (error) throw new Error(error.message)
	return data ? toArticle(data) : null
}
