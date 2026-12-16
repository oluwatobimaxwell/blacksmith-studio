/**
 * The seam — now the real endpoint.
 *
 * Everything above this file is written against `SearchResponse` and
 * has no idea where results come from. All this does is call the
 * generated SDK and rename the wire's snake_case into the shapes the
 * UI reads.
 */

import { searchRetrieve } from '@blacksmith/api'
import type { SearchHit, SearchRequest, SearchResponse, WireHit, WireResponse } from './types'

export async function runSearch(request: SearchRequest): Promise<SearchResponse> {
  const { data } = await searchRetrieve({
    query: {
      q: request.q,
      project_id: request.projectId,
      sort: request.sort,
      limit: request.limit,
      ...(request.family ? { family: request.family } : {}),
      ...(request.window ? { window: request.window } : {}),
    },
    throwOnError: true,
  })
  return toResponse(data)
}

function toResponse(wire: WireResponse): SearchResponse {
  return {
    hits: wire.hits.map(toHit),
    total: wire.total,
    facets: {
      families: wire.facets.families ?? [],
      kinds: wire.facets.kinds ?? [],
    },
    strategy: wire.strategy,
    tookMs: wire.took_ms,
  }
}

function toHit(wire: WireHit): SearchHit {
  return {
    id: wire.id,
    kind: wire.kind as SearchHit['kind'],
    title: wire.title,
    snippet: wire.snippet,
    trail: {
      workspaceId: wire.trail.workspace_id,
      workspaceName: wire.trail.workspace_name,
      projectId: wire.trail.project_id,
      projectName: wire.trail.project_name,
      parentId: wire.trail.parent_id,
      parentLabel: wire.trail.parent_label,
    },
    updatedAt: wire.updated_at,
    avatarUrl: wire.avatar_url,
    match: wire.match as SearchHit['match'],
    score: wire.score,
    meta: wire.meta.map((entry) => ({
      label: entry.label,
      tone: entry.tone as SearchHit['meta'][number]['tone'],
    })),
    matchedTerms: wire.matched_terms,
  }
}
