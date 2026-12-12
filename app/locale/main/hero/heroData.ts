import 'server-only'
import { createAdminClient } from '@/utils/supabase/admin'

export type HeroSlide = { desktopBackground: string | null; desktopItem: string | null; mobileBackground: string | null; mobileItem: string | null; position: number }
export async function getHeroDesign() {
	const admin = createAdminClient()
	const [{ data: settings }, { data: slides }] = await Promise.all([
		admin.from('hero_design_settings').select('desktop_slide_count,mobile_slide_count').eq('id', true).maybeSingle(),
		admin.from('hero_design_slides').select('position,desktop_background_url,desktop_item_url,mobile_background_url,mobile_item_url').order('position'),
	])
	return { desktopCount: settings?.desktop_slide_count ?? 1, mobileCount: settings?.mobile_slide_count ?? 1, slides: (slides ?? []).map(slide => ({ position: slide.position, desktopBackground: slide.desktop_background_url, desktopItem: slide.desktop_item_url, mobileBackground: slide.mobile_background_url, mobileItem: slide.mobile_item_url })) as HeroSlide[] }
}
