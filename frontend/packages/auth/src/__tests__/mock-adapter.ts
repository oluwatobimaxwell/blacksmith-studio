import { vi } from 'vitest'
import { clearTokens, setTokens } from '@blacksmith/api'
import type { AuthAdapter, AuthUser } from '../types'

export interface MockAdapterOptions {
  initialUser?: AuthUser | null
  signInResult?: { success: boolean; user?: AuthUser; error?: { code: string; message: string } }
  signUpResult?: { success: boolean; user?: AuthUser; error?: { code: string; message: string } }
  socialSignInResult?: {
    success: boolean
    user?: AuthUser
    isNewUser?: boolean
    error?: { code: string; message: string }
  }
  forgotResult?: { success: boolean; error?: { code: string; message: string } }
  resetResult?: { success: boolean; error?: { code: string; message: string } }
  changeResult?: { success: boolean; error?: { code: string; message: string } }
  socialProviders?: AuthAdapter['socialProviders']
}

/**
 * Test harness for the new auth flow.
 *
 * `AuthProvider` reads the user from `useAuthUser`, which queries
 * `/api/auth/me/`. To keep specs lightweight (no msw) we:
 *
 *  - install a global `fetch` stub that answers `/api/auth/me/` with the
 *    current user (or 401 when signed out), and
 *  - drive that user through the same `setTokens` / `clearTokens` plumbing
 *    the real adapter uses, so `useAuthUser` flips its `enabled` flag
 *    exactly like it would in production.
 */
export function createMockAdapter(options: MockAdapterOptions = {}) {
  let currentUser: AuthUser | null = options.initialUser ?? null
  const listeners: Array<(u: AuthUser | null) => void> = []

  installFetchMock(() => currentUser)
  syncTokens(currentUser)

  const adapter: AuthAdapter = {
    socialProviders: options.socialProviders ?? ['github', 'google'],
    signInWithEmail: vi.fn(async () => {
      const result = options.signInResult ?? { success: true, user: defaultUser() }
      if (result.success && result.user) {
        currentUser = result.user
        syncTokens(currentUser)
        listeners.forEach((cb) => cb(currentUser))
      }
      return result
    }),
    signUpWithEmail: vi.fn(async () => {
      const result = options.signUpResult ?? { success: true, user: defaultUser() }
      if (result.success && result.user) {
        currentUser = result.user
        syncTokens(currentUser)
        listeners.forEach((cb) => cb(currentUser))
      }
      return result
    }),
    signInWithSocial: vi.fn(async () => {
      const result = options.socialSignInResult ?? {
        success: false,
        error: { code: 'auth/unsupported', message: 'no' },
      }
      if (result.success && result.user) {
        currentUser = result.user
        syncTokens(currentUser)
        listeners.forEach((cb) => cb(currentUser))
      }
      return result
    }),
    sendPasswordResetEmail: vi.fn(async () => options.forgotResult ?? { success: true as const }),
    confirmPasswordReset: vi.fn(async () => options.resetResult ?? { success: true as const }),
    changePassword: vi.fn(async () => options.changeResult ?? { success: true as const }),
    signOut: vi.fn(async () => {
      currentUser = null
      syncTokens(null)
      listeners.forEach((cb) => cb(null))
    }),
    getCurrentUser: () => currentUser,
    onAuthStateChanged: (cb) => {
      listeners.push(cb)
      cb(currentUser)
      return () => {
        const idx = listeners.indexOf(cb)
        if (idx > -1) listeners.splice(idx, 1)
      }
    },
  }

  return adapter
}

function syncTokens(user: AuthUser | null) {
  if (user) {
    setTokens({ access: 'test-access', refresh: 'test-refresh' })
  } else {
    clearTokens()
  }
}

/**
 * Install a global fetch stub. Idempotent — subsequent calls just update
 * the lookup so multiple `createMockAdapter` instances within a test file
 * share one fetch override.
 */
let userLookup: () => AuthUser | null = () => null
function installFetchMock(lookup: () => AuthUser | null) {
  userLookup = lookup
  if ((globalThis as Record<string, unknown>).__authMockInstalled) return
  ;(globalThis as Record<string, unknown>).__authMockInstalled = true

  const originalFetch = globalThis.fetch
  globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
    if (url.endsWith('/api/auth/me/')) {
      const user = userLookup()
      if (!user) {
        return new Response(JSON.stringify({ detail: 'Not authenticated.' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        })
      }
      return new Response(JSON.stringify(djangoUserFromAuthUser(user)), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }
    return originalFetch ? originalFetch(input, init) : new Response(null, { status: 404 })
  }) as typeof globalThis.fetch
}

function djangoUserFromAuthUser(user: AuthUser) {
  const [first = '', last = ''] = (user.displayName ?? '').split(' ')
  return {
    id: Number.isFinite(Number(user.id)) ? Number(user.id) : 1,
    email: user.email,
    first_name: first || user.email.split('@')[0],
    last_name: last,
    date_joined: new Date(0).toISOString(),
  }
}

export function defaultUser(): AuthUser {
  return {
    id: '1',
    email: 'user@example.com',
    displayName: 'Test User',
    photoURL: null,
    emailVerified: true,
    providerId: 'password',
  }
}
