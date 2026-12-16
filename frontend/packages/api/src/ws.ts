/**
 * WebSocket helpers — shared between every consumer that opens a WS
 * to the backend (sprint events, voice calls, future channels…).
 *
 * - `wsBaseUrl()` — the `ws://` / `wss://` peer of `API_URL`.
 * - `buildWsUrl(path, token?)` — builds a fully-qualified WS URL,
 *   appending `?token=…` for the JWT-in-query auth convention used
 *   by `apps/ai/consumers/auth.py` and `apps/sprints/consumers/...`.
 */

import { API_URL } from './api-url'

/**
 * `ws://localhost:8000` for dev, `wss://…` in production — derived
 * from `API_URL`, so every environment gets the matching WS URL.
 */
export function wsBaseUrl(): string {
  return API_URL.replace(/^http/, 'ws')
}

/**
 * Compose a fully-qualified WS URL from a path. The path should start
 * with a leading slash (`/ws/sprints/<id>/`). When `token` is passed,
 * it's URL-encoded and appended as `?token=…` (or `&token=…` when the
 * path already carries a query string).
 *
 *   buildWsUrl('/ws/sprints/abc/', 'jwt')
 *   // → 'ws://localhost:8000/ws/sprints/abc/?token=jwt'
 */
export function buildWsUrl(path: string, token?: string): string {
  const base = `${wsBaseUrl()}${path}`
  if (!token) return base
  const separator = path.includes('?') ? '&' : '?'
  return `${base}${separator}token=${encodeURIComponent(token)}`
}
