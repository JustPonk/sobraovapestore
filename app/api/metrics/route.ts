import { NextResponse, type NextRequest } from 'next/server'

import { NO_COUNT_COOKIE, parseMetric } from '@/utils/metrics'
import { createAdminClient } from '@/utils/supabase/admin'

const BOT_RE = /bot|crawl|spider|slurp|preview|headless|lighthouse|facebookexternalhit|whatsapp/i
const MAX_PER_MINUTE = 300

// Tope global por minuto, para que nadie llene la base a pedidos.
let windowStart = 0
let windowCount = 0

export async function POST(req: NextRequest) {
	const done = new NextResponse(null, { status: 204 })
	// En desarrollo no se cuenta: usa la misma base que la tienda real.
	if (process.env.NODE_ENV !== 'production') return done
	if (req.headers.get('sec-fetch-site') !== 'same-origin') return done
	if (req.cookies.has(NO_COUNT_COOKIE)) return done
	if (BOT_RE.test(req.headers.get('user-agent') ?? 'bot')) return done

	const now = Date.now()
	if (now - windowStart > 60_000) {
		windowStart = now
		windowCount = 0
	}
	if (++windowCount > MAX_PER_MINUTE) return done

	const body = await req.text()
	if (body.length > 300) return done
	let metric = null
	try {
		metric = parseMetric(JSON.parse(body))
	} catch {
		return done
	}
	if (!metric) return done
	const { error } = await createAdminClient().rpc('increment_site_stat', { p_event: metric.event, p_key: metric.key })
	if (error) console.warn('[metrics]', error.message)
	return done
}
