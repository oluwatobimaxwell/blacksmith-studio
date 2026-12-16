/**
 * Persistent JWT store, backed by `localStorage`.
 *
 * The api package is auth-mechanism-agnostic, but every adapter still needs
 * somewhere durable to keep the Django access + refresh tokens between
 * page loads. Putting that here means:
 *
 *  - The default token provider (in `token-provider.ts`) can read from the
 *    store without an adapter being wired up.
 *  - The auto-refresh interceptor can rotate tokens on 401 without going
 *    through any adapter.
 *  - Logout is a single `clearTokens()` call.
 *
 * SSR-safe: every accessor short-circuits when `window` is undefined.
 */

const ACCESS_KEY = 'bksm.access'
const REFRESH_KEY = 'bksm.refresh'

export interface AuthTokens {
  access: string
  refresh: string
}

type Listener = (tokens: AuthTokens | null) => void

const listeners = new Set<Listener>()

function hasStorage(): boolean {
  return typeof window !== 'undefined' && !!window.localStorage
}

export function getAccessToken(): string | null {
  if (!hasStorage()) return null
  return window.localStorage.getItem(ACCESS_KEY)
}

export function getRefreshToken(): string | null {
  if (!hasStorage()) return null
  return window.localStorage.getItem(REFRESH_KEY)
}

export function getTokens(): AuthTokens | null {
  const access = getAccessToken()
  const refresh = getRefreshToken()
  if (!access || !refresh) return null
  return { access, refresh }
}

export function setTokens(tokens: AuthTokens): void {
  if (!hasStorage()) return
  window.localStorage.setItem(ACCESS_KEY, tokens.access)
  window.localStorage.setItem(REFRESH_KEY, tokens.refresh)
  listeners.forEach((l) => l(tokens))
}

export function clearTokens(): void {
  if (!hasStorage()) return
  window.localStorage.removeItem(ACCESS_KEY)
  window.localStorage.removeItem(REFRESH_KEY)
  listeners.forEach((l) => l(null))
}

/** Subscribe to changes. Useful for cross-tab logout / login propagation. */
export function subscribeTokens(listener: Listener): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

// Cross-tab sync — `storage` only fires in *other* tabs when a tab updates
// localStorage. Listeners hear it as a normal token change.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== ACCESS_KEY && event.key !== REFRESH_KEY) return
    listeners.forEach((l) => l(getTokens()))
  })
}
