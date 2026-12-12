import { searchPublicCatalog } from '@/utils/publicCatalog'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
	const { searchParams } = new URL(request.url)
	const catalog = await searchPublicCatalog(searchParams.get('q'))

	return Response.json(catalog, {
		headers: {
			'Cache-Control': 'public, max-age=60, s-maxage=300',
			'Access-Control-Allow-Origin': '*',
		},
	})
}
