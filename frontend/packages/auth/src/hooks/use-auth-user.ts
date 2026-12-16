import { useSyncExternalStore } from 'react'
import { authMeRetrieveOptions, getAccessToken, subscribeTokens, type User, useApiQuery } from '@blacksmith/api'
import type { AuthUser } from '../types'

/**
 * Reactive "is there an access token in storage right now?" — `useState` +
 * an effect would work, but `useSyncExternalStore` is the right primitive
 * for tearing-free reads from an external store and pairs nicely with the
 * cross-tab `storage` listener inside `token-store.ts`.
 */
function useHasAccessToken(): boolean {
  return useSyncExternalStore(
    (cb) => subscribeTokens(() => cb()),
    () => !!getAccessToken(),
    () => false,
  )
}

export interface UseAuthUserResult {
  user: AuthUser | null
  /** True while the auth-me request is in flight. False when no token is
   *  present (we don't even try, so there's nothing to wait for). */
  isLoading: boolean
  /** Convenience: `!!user`. */
  isAuthenticated: boolean
  errorMessage: string | null
}

/**
 * The single source of truth for "is the user authenticated?".
 *
 * Authentication is only complete once the Django `/api/auth/me/` endpoint
 * returns a user — that happens after the Firebase ID token has been
 * exchanged for a Django JWT. If the query has no token, or returns 401,
 * the hook resolves to `user: null` and the caller should treat the
 * session as anonymous.
 */
export function useAuthUser(): UseAuthUserResult {
  const hasToken = useHasAccessToken()
  const query = useApiQuery({
    ...authMeRetrieveOptions(),
    enabled: hasToken,
  })

  const user: AuthUser | null = hasToken && query.data ? mapDjangoUser(query.data) : null

  return {
    user,
    isLoading: hasToken && query.isPending,
    isAuthenticated: !!user,
    errorMessage: query.errorMessage,
  }
}

function mapDjangoUser(u: User): AuthUser {
  const builtName = u.first_name ? `${u.first_name}${u.last_name ? ' ' + u.last_name : ''}` : null
  return {
    id: String(u.id),
    email: u.email,
    displayName: builtName,
    photoURL: null,
    emailVerified: true,
    providerId: 'firebase',
  }
}
