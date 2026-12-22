/**
 * The federated search contract.
 *
 * Mirrors what `GET /api/search/` returns, in the shapes the UI reads.
 * The generated types are the source of truth for the wire; this file
 * is the source of truth for the two things the wire deliberately
 * leaves to the client — the family a kind belongs to, and the route
 * a hit opens.
 */

import type { SearchHit as WireHit, SearchResponse as WireResponse } from '@blacksmith/api'

/** One searchable object type. Maps 1:1 onto a backend model. */
export type SearchKind =
  | 'session'
  | 'chat'
  | 'task'
  | 'sprint'
  | 'feature'
  | 'doc'
  | 'note'
  | 'channel'
  | 'message'
  | 'walkthrough'
  | 'meeting'
  | 'teammate'
  | 'member'
  | 'topic'
  | 'tech'
  | 'project'

/**
 * The grouping a person actually thinks in. Thirteen kinds is a
 * taxonomy; six families is a menu.
 */
export type SearchFamily = 'chats' | 'work' | 'knowledge' | 'conversation' | 'people' | 'learning' | 'places'

/**
 * How the row earned its place.
 *
 * The index ranks with pgvector, so a hit often contains none of the
 * words that were typed. Every generic search UI renders that as a
 * bug. Carrying the signal lets a row say "matched on meaning"
 * instead of leaving the reader to wonder why "session expiry"
 * surfaced for "login keeps dropping".
 */
export type MatchSignal = 'lexical' | 'semantic' | 'both'

/**
 * How wide to cast — and the outer bound of what the caller may see.
 *
 * Derived from the URL, never chosen: search reaches the project you
 * have open. There is no "everywhere", and nothing on screen offers
 * one, because the endpoint would have to refuse it.
 */
export type SearchScope = 'project' | 'workspace'

/** Recency window. `null` is "any time". */
export type SearchWindow = '24h' | '7d' | '30d' | '90d'

export type SearchSort = 'relevance' | 'recent'

/**
 * Where the object lives, rendered as a trail under the title.
 *
 * `parentId` is what a link needs — the sprint a task is in, the
 * channel a message is in, the track a topic is in. The API sends ids
 * and names and never a path: which screen a task opens on is a
 * routing decision, and a backend that emitted app paths would need a
 * redeploy to survive a route rename.
 */
export interface SearchTrail {
  workspaceId: string
  workspaceName: string
  projectId: string
  projectName: string
  parentId: string
  parentLabel: string
}

export interface SearchMeta {
  label: string
  tone: 'neutral' | 'success' | 'warning' | 'danger'
}

export interface SearchHit {
  id: string
  kind: SearchKind
  title: string
  snippet: string
  trail: SearchTrail
  updatedAt: string
  avatarUrl: string
  match: MatchSignal
  score: number
  meta: SearchMeta[]
  /**
   * Terms the ranker actually matched. Empty on a pure semantic hit,
   * which is exactly why highlighting is driven by this and not by
   * splitting the query.
   */
  matchedTerms: string[]
}

export interface SearchRequest {
  q: string
  /**
   * Always present. The endpoint re-derives what this caller may read
   * from their own memberships rather than trusting the id — the
   * client sends where it is, not what it is allowed to see.
   */
  projectId: string
  family: SearchFamily | ''
  window: SearchWindow | ''
  sort: SearchSort
  limit: number
}

export interface SearchFacet {
  key: string
  label: string
  count: number
}

export interface SearchResponse {
  hits: SearchHit[]
  /** Total before `limit` — drives "showing 8 of 24". */
  total: number
  /**
   * Counted *before* the family filter is applied, so picking "Docs"
   * does not collapse every other row to zero and strand the reader
   * inside the facet they just chose.
   */
  facets: {
    families: SearchFacet[]
    kinds: SearchFacet[]
  }
  /** What the ranker leaned on. `lexical` means the vector leg was
   *  unavailable, not that nothing matched semantically. */
  strategy: 'lexical' | 'semantic' | 'hybrid'
  tookMs: number
}

/** Wire shapes, re-exported so the mapper can name what it consumes. */
export type { WireHit, WireResponse }
