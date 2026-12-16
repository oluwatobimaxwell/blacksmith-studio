import { http, HttpResponse } from 'msw'
import { SEARCH_CORPUS } from '../fixtures'

const API_URL = 'http://localhost:8000'

const KIND_FAMILY: Record<string, string> = {
  task: 'work',
  sprint: 'work',
  feature: 'work',
  doc: 'knowledge',
  note: 'knowledge',
  channel: 'conversation',
  message: 'conversation',
  meeting: 'conversation',
  teammate: 'people',
  member: 'people',
  topic: 'learning',
  tech: 'learning',
  project: 'places',
}

/**
 * Stands in for `GET /api/search/`, faithfully enough for the surface.
 *
 * It reproduces the two behaviours the UI is built around — a match on
 * any of title/snippet, and facets counted *before* the family filter
 * — because those are what the components are asserted against. How
 * well the real ranker ranks is the endpoint's own test to keep.
 */
export const searchHandlers = [
  http.get(`${API_URL}/api/search/`, ({ request }) => {
    const params = new URL(request.url).searchParams
    const query = (params.get('q') ?? '').trim().toLowerCase()
    if (!query) {
      return HttpResponse.json({
        hits: [],
        total: 0,
        facets: { families: [], kinds: [] },
        strategy: 'lexical',
        took_ms: 1,
      })
    }

    const terms = query.split(/\s+/).filter((term) => term.length > 1)
    const matched = SEARCH_CORPUS.filter((hit) => {
      const haystack = `${hit.title} ${hit.snippet}`.toLowerCase()
      return hit.match === 'semantic' || terms.some((term) => haystack.includes(term))
    })

    const families = count(matched.map((hit) => KIND_FAMILY[hit.kind] ?? 'work'))
    const kinds = count(matched.map((hit) => hit.kind))

    const family = params.get('family')
    const shown = family ? matched.filter((hit) => KIND_FAMILY[hit.kind] === family) : matched
    const limit = Number(params.get('limit') ?? 30)
    const sorted =
      params.get('sort') === 'recent'
        ? [...shown].sort((a, b) => b.updated_at.localeCompare(a.updated_at))
        : [...shown].sort((a, b) => b.score - a.score)

    return HttpResponse.json({
      hits: sorted.slice(0, limit),
      total: sorted.length,
      // Counted before the family filter, exactly as the endpoint does.
      facets: { families, kinds },
      strategy: 'hybrid',
      took_ms: 3,
    })
  }),
]

function count(keys: string[]) {
  const tally = new Map<string, number>()
  for (const key of keys) tally.set(key, (tally.get(key) ?? 0) + 1)
  return [...tally].map(([key, value]) => ({
    key,
    label: key,
    count: value,
  }))
}
