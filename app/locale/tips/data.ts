import 'server-only'
import { createAdminClient } from '@/utils/supabase/admin'

export type TipArticleBlock = { heading: string; body: string }
export type TipArticle = { id: string; title: string; slug: string; excerpt: string; coverImageUrl: string | null; content: TipArticleBlock[]; publishedAt: string | null }

function blocks(value: unknown): TipArticleBlock[] {
	if (!Array.isArray(value)) return []
	return value.map((item) => ({ heading: String((item as Record<string, unknown>)?.heading ?? ''), body: String((item as Record<string, unknown>)?.body ?? '') })).filter((item) => item.heading || item.body)
}
function map(row: Record<string, unknown>): TipArticle { return { id: String(row.id), title: String(row.title), slug: String(row.slug), excerpt: String(row.excerpt ?? ''), coverImageUrl: typeof row.cover_image_url === 'string' ? row.cover_image_url : null, content: blocks(row.content), publishedAt: typeof row.published_at === 'string' ? row.published_at : null } }

export async function getPublishedTips(): Promise<TipArticle[]> {
	const { data, error } = await createAdminClient().from('tips_articles').select('id,title,slug,excerpt,cover_image_url,content,published_at').eq('status','published').lte('published_at', new Date().toISOString()).order('published_at', { ascending: false })
	if (error) throw new Error(error.message)
	return (data ?? []).map((row) => map(row as Record<string, unknown>))
}
export async function getPublishedTip(slug: string): Promise<TipArticle | null> {
	const { data, error } = await createAdminClient().from('tips_articles').select('id,title,slug,excerpt,cover_image_url,content,published_at').eq('status','published').eq('slug',slug).lte('published_at', new Date().toISOString()).maybeSingle()
	if (error) throw new Error(error.message)
	return data ? map(data as Record<string, unknown>) : null
}
