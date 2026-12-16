import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useAuthUser } from '../../hooks/use-auth-user'
import type { AuthAdapter, AuthUser } from '../../types'

interface AuthContextValue {
  user: AuthUser | null
  loading: boolean
  adapter: AuthAdapter
  /** Only someone invited may make an account: the sign-up link is hidden and the sign-up page says so. */
  isSignUpInviteOnly: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

interface AuthProviderProps {
  adapter: AuthAdapter
  children: ReactNode
  /** Hard upper bound on how long the bootstrap will wait for Firebase
   *  to restore its persisted session before releasing the loading
   *  screen. Defaults to 3 s. The Django `/api/auth/me/` query stays
   *  authoritative for "is the user actually signed in?" — Firebase
   *  just tells us *whether to attempt* a token exchange. When it's
   *  slow (corp VPN, blocked Google APIs, throttled DNS) the app
   *  shouldn't sit on a white screen for minutes waiting. */
  firebaseReadyTimeoutMs?: number
  /** Only someone invited may make an account, as on a self-hosted Studio. Default: false. */
  isSignUpInviteOnly?: boolean
}

/**
 * Owns the auth context. Authentication is "complete" when both:
 *   1. The Firebase auth-state listener has resolved its initial value
 *      (so we know whether to attempt the Django token exchange), and
 *   2. The `/api/auth/me/` query has resolved.
 *
 * Until both finish, `loading` is true and downstream guards keep
 * rendering the loading screen instead of bouncing to /login. A
 * timeout escape hatch flips the Firebase gate to "ready" if the
 * SDK takes too long — we still surface the late callback when it
 * arrives, but the page paints in the meantime.
 */
export function AuthProvider({
  adapter,
  children,
  firebaseReadyTimeoutMs = 3000,
  isSignUpInviteOnly = false,
}: AuthProviderProps) {
  const [isFirebaseReady, setIsFirebaseReady] = useState(false)
  const { user, isLoading: userLoading } = useAuthUser()

  // We still subscribe to the adapter — not to get the user (that comes
  // from useAuthUser) — but to learn when Firebase has finished restoring
  // its persisted session.
  useEffect(() => {
    let resolved = false
    const markReady = () => {
      if (resolved) return
      resolved = true
      setIsFirebaseReady(true)
    }

    const unsubscribe = adapter.onAuthStateChanged(markReady)

    const timeoutId = window.setTimeout(() => {
      if (resolved) return
      // Firebase didn't restore within the budget. Release the
      // bootstrap so the rest of the app can paint; the late
      // `onAuthStateChanged` callback above is still wired and will
      // update auth state when it eventually fires.
      console.warn(
        `[auth] Firebase took longer than ${firebaseReadyTimeoutMs}ms to ` +
          'restore its session. Releasing the bootstrap; auth state ' +
          'will update when Firebase responds.',
      )
      markReady()
    }, firebaseReadyTimeoutMs)

    return () => {
      window.clearTimeout(timeoutId)
      unsubscribe()
    }
  }, [adapter, firebaseReadyTimeoutMs])

  const loading = !isFirebaseReady || userLoading

  const value = useMemo<AuthContextValue>(
    () => ({ user, loading, adapter, isSignUpInviteOnly }),
    [user, loading, adapter, isSignUpInviteOnly],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuthContext() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuthContext must be used within an AuthProvider')
  }
  return ctx
}
