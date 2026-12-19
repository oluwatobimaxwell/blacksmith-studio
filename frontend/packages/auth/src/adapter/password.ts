import {
  authChangePasswordCreate,
  authLoginCreate,
  authMeRetrieve,
  authPasswordResetConfirmCreate,
  authPasswordResetCreate,
  authRegisterCreate,
  clearTokens,
  getAccessToken,
  setTokens,
} from '@blacksmith/api'
import type { AuthAdapter, AuthError, AuthUser } from '../types'
import { accountUser } from './utils/account-user'
import { apiAuthError } from './utils/api-auth-error'
import { splitName } from './utils/split-name'

const SIGNED_IN: AuthUser = {
  id: '',
  email: '',
  displayName: null,
  photoURL: null,
  emailVerified: true,
  providerId: 'password',
}

const UNAUTHORIZED = 401
const SESSION_RETRY_MS = 2000

type Outcome = { success: true } | { success: false; error: AuthError }

/**
 * Signing in with the accounts Studio keeps itself: an email and a password, no Firebase. Its tokens are the only
 * session, so a page that loads with them is signed in once Studio agrees. Treat it as a singleton, made once at app boot.
 */
export function createPasswordAuthAdapter(): AuthAdapter {
  let currentUser: AuthUser | null = null
  let listeners: Array<(user: AuthUser | null) => void> = []
  let initialized = false

  function notify(user: AuthUser | null) {
    currentUser = user
    initialized = true
    listeners.forEach((callback) => callback(user))
  }

  async function signedIn(tokens: { access: string; refresh: string }): Promise<AuthUser> {
    setTokens(tokens)
    const { data } = await authMeRetrieve()
    const user = accountUser(data, SIGNED_IN)
    notify(user)
    return user
  }

  async function outcome(call: Promise<{ error?: unknown }>): Promise<Outcome> {
    const { error } = await call
    return error ? { success: false, error: apiAuthError(error) } : { success: true }
  }

  /** Only Studio saying the tokens are no good signs the page out. Studio being unreachable, as while it restarts,
   *  is waited out: the check runs again until Studio answers. */
  async function checkSession(): Promise<void> {
    try {
      const { data, response } = await authMeRetrieve()
      if (data) return notify(accountUser(data, SIGNED_IN))
      if (response?.status === UNAUTHORIZED) return notify(null)
    } catch {
      // Studio did not answer; try again below.
    }
    setTimeout(checkSession, SESSION_RETRY_MS)
  }

  if (getAccessToken()) {
    checkSession()
  } else {
    notify(null)
  }

  return {
    socialProviders: [],

    async signInWithEmail(email, password) {
      const { data, error } = await authLoginCreate({ body: { email, password } })
      if (error || !data) return { success: false, error: apiAuthError(error) }
      return { success: true, user: await signedIn(data) }
    },

    async signUpWithEmail(email, password, displayName) {
      const { data, error } = await authRegisterCreate({
        body: { email, password, password_confirm: password, ...splitName(displayName) },
      })
      if (error || !data) return { success: false, error: apiAuthError(error) }
      return { success: true, user: await signedIn(data), isNewUser: true }
    },

    async signInWithSocial() {
      return {
        success: false,
        error: { code: 'auth/unsupported-provider', message: 'That sign-in method isn’t available.' },
      }
    },

    sendPasswordResetEmail: (email) => outcome(authPasswordResetCreate({ body: { email } })),

    confirmPasswordReset: (code, newPassword) =>
      outcome(authPasswordResetConfirmCreate({ body: { code, new_password: newPassword } })),

    changePassword: (currentPassword, newPassword) =>
      outcome(authChangePasswordCreate({ body: { old_password: currentPassword, new_password: newPassword } })),

    async signOut() {
      clearTokens()
      notify(null)
    },

    getCurrentUser() {
      return currentUser
    },

    onAuthStateChanged(callback) {
      listeners.push(callback)
      if (initialized) callback(currentUser)
      return () => {
        listeners = listeners.filter((listener) => listener !== callback)
      }
    },
  }
}
