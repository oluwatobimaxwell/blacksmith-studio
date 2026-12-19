/**
 * Auto-refresh on 401.
 *
 * Wires a response interceptor onto the generated `client` that detects
 * Django-SimpleJWT "token_not_valid" responses, hits POST /api/auth/refresh/
 * once, stores the rotated tokens, and replays the original request with
 * the new access token.
 *
 *  - Single-flight: parallel 401s share one refresh promise.
 *  - The refresh endpoint itself is never retried — that would loop.
 *  - When Studio refuses the refresh token we clear tokens and return the
 *    original 401 so callers can show a sensible auth error / redirect to
 *    login. When Studio can't be reached (it is restarting, say) the tokens
 *    are kept: being unreachable says nothing about them.
 *  - The replay is sent from a copy taken before the request went out:
 *    sending a request reads its body, and a read body can't be sent again.
 */

import { client } from './generated/client.gen'
import { clearTokens, getRefreshToken, setTokens, type AuthTokens } from './token-store'

const REFRESH_PATH = '/api/auth/refresh/'

/** Studio could not be reached, or failed, so whether the refresh token is good is unknown. */
const UNREACHABLE = 'unreachable'
type Refreshed = AuthTokens | null | typeof UNREACHABLE

let pendingRefresh: Promise<Refreshed> | null = null

/** Each request in flight, with its unsent copy to replay. */
const replays = new WeakMap<Request, Request>()

/** Token-shape we get back from `/api/auth/refresh/`. */
interface RefreshResponse {
  access: string
  refresh: string
}

/** The rotated tokens; null when Studio refused the refresh token; UNREACHABLE when it gave no verdict. */
async function callRefresh(baseUrl: string): Promise<Refreshed> {
  const refresh = getRefreshToken()
  if (!refresh) return null
  let response: Response
  try {
    response = await fetch(`${baseUrl}${REFRESH_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh }),
    })
  } catch {
    return UNREACHABLE
  }
  if (response.status >= 500) return UNREACHABLE
  if (!response.ok) return null
  const data = (await response.json()) as RefreshResponse
  if (!data?.access || !data?.refresh) return null
  const tokens: AuthTokens = { access: data.access, refresh: data.refresh }
  setTokens(tokens)
  return tokens
}

function isUnauthorizedTokenError(response: Response): boolean {
  // Django-SimpleJWT returns 401. We don't read the body here to keep the
  // response stream intact for the caller — `401 + Authorization header
  // present on the original request` is a good-enough heuristic.
  return response.status === 401
}

function getBaseUrl(request: Request): string {
  const url = new URL(request.url)
  return url.origin
}

export function installAutoRefresh(): void {
  client.interceptors.request.use((request) => {
    if (request.headers.get('Authorization')) replays.set(request, request.clone())
    return request
  })

  client.interceptors.response.use(async (response, request) => {
    // Skip the refresh endpoint itself — recursion would loop.
    if (request.url.endsWith(REFRESH_PATH)) return response
    if (!isUnauthorizedTokenError(response)) return response
    if (!request.headers.get('Authorization')) return response

    pendingRefresh = pendingRefresh ?? callRefresh(getBaseUrl(request)).finally(() => (pendingRefresh = null))
    const tokens = await pendingRefresh

    if (tokens === UNREACHABLE) return response
    if (!tokens) {
      clearTokens()
      return response
    }

    // Replay the original request with the new access token.
    const retried = await fetch(
      new Request(replays.get(request) ?? request, {
        headers: mergeAuthHeader(request.headers, tokens.access),
      }),
    )
    return retried
  })
}

function mergeAuthHeader(headers: Headers, accessToken: string): Headers {
  const next = new Headers(headers)
  next.set('Authorization', `Bearer ${accessToken}`)
  return next
}
