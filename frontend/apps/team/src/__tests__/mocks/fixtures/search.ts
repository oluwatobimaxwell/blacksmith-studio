/**
 * A small search corpus, in the wire's own shape.
 *
 * Enough kinds to exercise grouping, the semantic marker and the
 * facet counts — and deliberately small, because these tests are
 * about how the surface behaves, not about how well the ranker ranks.
 * That question belongs to the endpoint's own tests.
 */

import type { SearchHit } from '@blacksmith/api'

export const SEARCH_PROJECT_ID = 'p-1'
const WORKSPACE_ID = 'w-1'

/** A hit's trail: Atlas's, with whatever `over` replaces. */
export function searchTrail(over: Partial<SearchHit['trail']> = {}): SearchHit['trail'] {
  return {
    workspace_id: WORKSPACE_ID,
    workspace_name: 'Northwind',
    project_id: SEARCH_PROJECT_ID,
    project_name: 'Atlas',
    parent_id: '',
    parent_label: '',
    ...over,
  }
}

function trail(parentId = '', parentLabel = '') {
  return searchTrail({ parent_id: parentId, parent_label: parentLabel })
}

/** A hit in the wire's shape, Atlas's unless `over` names another trail. */
export function buildSearchHit(over: Partial<SearchHit> & Pick<SearchHit, 'id' | 'kind' | 'title'>): SearchHit {
  return {
    snippet: '',
    trail: trail(),
    updated_at: '2026-08-20T10:00:00Z',
    avatar_url: '',
    meta: [],
    match: 'lexical',
    score: 6,
    matched_terms: [],
    ...over,
  } as SearchHit
}

export const SEARCH_CORPUS: SearchHit[] = [
  buildSearchHit({
    id: 'ch-1',
    kind: 'session',
    title: 'Fix the login loop',
    snippet: 'The token expired while the page was open, so it kept bouncing.',
    matched_terms: ['token'],
    score: 7.5,
  }),
  buildSearchHit({
    id: 't-1',
    kind: 'task',
    title: 'Refresh the access token before it expires',
    snippet: 'The client only refreshes on a 401, so the first request fails.',
    trail: trail('s-1', 'Sprint 4'),
    matched_terms: ['auth', 'token'],
    meta: [{ label: 'In review', tone: 'warning' }],
    score: 8,
  }),
  buildSearchHit({
    id: 's-1',
    kind: 'sprint',
    title: 'Sprint 4 — Harden the session layer',
    snippet: 'One sprint on staying logged in.',
    // Shares none of the typed words — the row the palette marks.
    match: 'semantic',
    matched_terms: [],
    score: 5,
  }),
  buildSearchHit({
    id: 'd-1',
    kind: 'doc',
    title: 'Auth flow — decisions and dead ends',
    snippet: 'Why we hold the refresh token in memory.',
    trail: trail('', 'Docs'),
    matched_terms: ['auth'],
    meta: [{ label: 'Decision record', tone: 'neutral' }],
    score: 7,
  }),
  buildSearchHit({
    id: 'c-1',
    kind: 'channel',
    title: '#code-review',
    trail: trail('', 'Channels'),
    matched_terms: ['review'],
    score: 6,
  }),
  buildSearchHit({
    id: 'tp-1',
    kind: 'topic',
    title: 'Token-based authentication',
    snippet: 'What a bearer token is and why it expires.',
    trail: trail('backend', 'Backend · Module 3'),
    matched_terms: ['token'],
    score: 4,
  }),
  buildSearchHit({
    id: 'tech-1',
    kind: 'tech',
    title: 'pgvector',
    snippet: 'Postgres extension for vector columns.',
    trail: trail('', 'Tech'),
    matched_terms: ['pgvector'],
    score: 9,
  }),
]
