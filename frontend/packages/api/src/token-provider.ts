/**
 * Pluggable Authorization-token source for outgoing requests.
 *
 * The api package is auth-mechanism-agnostic: it doesn't know whether the
 * token came from email/password login, a Firebase exchange, or anything
 * else. The default reads from `token-store` (Django access JWT stored in
 * localStorage), which covers most apps without a custom adapter.
 *
 * An auth adapter can still call `setTokenProvider` at boot to source the
 * token from somewhere else entirely.
 */

import { getAccessToken } from './token-store'

export type TokenProvider = () => Promise<string | null> | string | null

const defaultProvider: TokenProvider = () => getAccessToken()

let provider: TokenProvider = defaultProvider

export function setTokenProvider(p: TokenProvider) {
  provider = p
}

export function getTokenProvider(): TokenProvider {
  return provider
}

export function resetTokenProvider() {
  provider = defaultProvider
}
