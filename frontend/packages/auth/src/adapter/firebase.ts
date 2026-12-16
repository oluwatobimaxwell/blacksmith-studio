import {
  EmailAuthProvider,
  type Auth,
  type User as FirebaseUser,
  confirmPasswordReset as firebaseConfirmPasswordReset,
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  onAuthStateChanged as firebaseOnAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail as firebaseSendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as firebaseSignOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth'
import { authFirebaseCreate, authMeRetrieve, clearTokens, parseApiError, setTokens } from '@blacksmith/api'
import { readAttribution } from '@blacksmith/common/attribution'
import type { AuthAdapter, AuthError, AuthUser, SocialProvider } from '../types'
import { socialAuthProvider } from './utils/social-auth-provider'

export interface FirebaseAuthAdapterConfig {
  /**
   * If true, every successful Firebase sign-in calls `authMeRetrieve()` to
   * sync/create the local Django user record. Defaults to true.
   */
  syncWithBackend?: boolean
}

/**
 * NOTE: this adapter calls `setTokenProvider` (a process-global) and subscribes
 * to Firebase's auth state. Treat it as a singleton — instantiate once at
 * app boot. Multiple instances would clobber each other's token provider.
 */
export function createFirebaseAuthAdapter(auth: Auth, config: FirebaseAuthAdapterConfig = {}): AuthAdapter {
  const syncWithBackend = config.syncWithBackend ?? true

  let currentUser: AuthUser | null = null
  let listeners: Array<(user: AuthUser | null) => void> = []
  // Tracks which Firebase uid we've already synced this session, so the
  // explicit method paths and the onAuthStateChanged listener don't both
  // hit `/api/auth/me/` for the same login event.
  let lastSyncedUid: string | null = null
  // Becomes true once Firebase has fired its first auth-state callback
  // (i.e. persistence has been restored). Subscribers added BEFORE this
  // moment must NOT receive an immediate callback with `null` — that would
  // briefly mark the user as logged-out and cause a flash to /login on
  // page reload before the real auth state resolves.
  let initialized = false

  /**
   * Exchanges the current Firebase ID token for Django JWTs and stores
   * them. Called after every successful Firebase auth event so the rest
   * of the app uses Django credentials. Errors propagate so callers can
   * surface them as auth failures.
   */
  async function exchangeAndStoreTokens(fbUser: FirebaseUser): Promise<void> {
    const idToken = await fbUser.getIdToken(/* forceRefresh */ true)
    const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''
    const { data, error } = await authFirebaseCreate({
      // Where they came from, kept by the server only when this call creates the account.
      body: { firebase_token: idToken, timezone, attribution: readAttribution() ?? undefined },
    })
    if (error || !data) {
      throw error ?? new Error('Failed to exchange Firebase token.')
    }
    setTokens({ access: data.access, refresh: data.refresh })
  }

  function notify(user: AuthUser | null) {
    currentUser = user
    listeners.forEach((cb) => cb(user))
  }

  async function syncFromFirebase(fbUser: FirebaseUser): Promise<AuthUser> {
    if (!syncWithBackend) return mapFirebaseUser(fbUser)

    try {
      const { data } = await authMeRetrieve()
      if (data) return mapDjangoUser(data, fbUser)
    } catch {
      // Fall back to the Firebase profile if the backend sync fails.
    }
    return mapFirebaseUser(fbUser)
  }

  async function syncAndNotify(fbUser: FirebaseUser): Promise<AuthUser> {
    const user = await syncFromFirebase(fbUser)
    lastSyncedUid = fbUser.uid
    notify(user)
    return user
  }

  // Single source of truth for auth state. Methods set `lastSyncedUid` after
  // their own sync so this listener doesn't re-fetch on the same uid.
  firebaseOnAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      lastSyncedUid = null
      initialized = true
      clearTokens()
      notify(null)
      return
    }
    if (fbUser.uid === lastSyncedUid) {
      initialized = true
      return
    }
    try {
      // Restored session on page reload: if we don't already have a Django
      // access token in storage, mint a fresh pair via the exchange. If we
      // do, the auto-refresh interceptor will rotate them when needed.
      const hasStoredAccess = typeof window !== 'undefined' && !!window.localStorage?.getItem('bksm.access')
      if (!hasStoredAccess) {
        await exchangeAndStoreTokens(fbUser)
      }
      await syncAndNotify(fbUser)
    } catch {
      lastSyncedUid = fbUser.uid
      notify(mapFirebaseUser(fbUser))
    } finally {
      initialized = true
    }
  })

  return {
    async signInWithEmail(email, password) {
      try {
        const cred = await signInWithEmailAndPassword(auth, email, password)
        await exchangeAndStoreTokens(cred.user)
        const user = await syncAndNotify(cred.user)
        return { success: true, user }
      } catch (err) {
        return { success: false, error: toAuthError(err) }
      }
    },

    async signUpWithEmail(email, password, displayName) {
      try {
        const cred = await createUserWithEmailAndPassword(auth, email, password)
        if (displayName) {
          await updateProfile(cred.user, { displayName })
          // Force-refresh so the next ID token carries the new displayName
          // (Django reads `name` off the token claims).
          await cred.user.getIdToken(true)
        }
        await exchangeAndStoreTokens(cred.user)
        const user = await syncAndNotify(cred.user)
        return { success: true, user }
      } catch (err) {
        return { success: false, error: toAuthError(err) }
      }
    },

    async signInWithSocial(provider: SocialProvider) {
      const authProvider = socialAuthProvider(provider)
      if (!authProvider) {
        return {
          success: false,
          error: {
            code: 'auth/unsupported-provider',
            message: 'That sign-in method isn’t available.',
          },
        }
      }
      try {
        const cred = await signInWithPopup(auth, authProvider)
        const isNewUser = getAdditionalUserInfo(cred)?.isNewUser ?? false
        try {
          await exchangeAndStoreTokens(cred.user)
        } catch (err) {
          // The provider let them in but our server would not. Signed in
          // to Firebase alone they would be neither in nor out, so they
          // leave Firebase too and the next try starts clean.
          await firebaseSignOut(auth)
          throw err
        }
        const user = await syncAndNotify(cred.user)
        return { success: true, user, isNewUser }
      } catch (err) {
        return { success: false, error: toAuthError(err) }
      }
    },

    async sendPasswordResetEmail(email) {
      try {
        await firebaseSendPasswordResetEmail(auth, email)
        return { success: true as const }
      } catch (err) {
        return { success: false as const, error: toAuthError(err) }
      }
    },

    async confirmPasswordReset(oobCode, newPassword) {
      try {
        await firebaseConfirmPasswordReset(auth, oobCode, newPassword)
        return { success: true as const }
      } catch (err) {
        return { success: false as const, error: toAuthError(err) }
      }
    },

    async changePassword(currentPassword, newPassword) {
      const fbUser = auth.currentUser
      if (!fbUser || !fbUser.email) {
        return {
          success: false as const,
          error: {
            code: 'auth/no-user',
            message: 'You need to be signed in to change your password.',
          },
        }
      }
      try {
        // Firebase requires recent re-authentication for password changes.
        const cred = EmailAuthProvider.credential(fbUser.email, currentPassword)
        await reauthenticateWithCredential(fbUser, cred)
      } catch (err) {
        // Reauth failures need a contextual message — generic
        // "incorrect email or password" reads wrong on this form.
        return {
          success: false as const,
          error: toAuthError(err, CHANGE_PASSWORD_REAUTH_OVERRIDES),
        }
      }
      try {
        await updatePassword(fbUser, newPassword)
        return { success: true as const }
      } catch (err) {
        return { success: false as const, error: toAuthError(err) }
      }
    },

    async signOut() {
      try {
        await firebaseSignOut(auth)
      } catch {
        // ignore network failures on sign-out
      }
      clearTokens()
      lastSyncedUid = null
      notify(null)
    },

    getCurrentUser() {
      return currentUser
    },

    onAuthStateChanged(callback) {
      listeners.push(callback)
      // Late subscribers (after Firebase has resolved) get the current state
      // immediately. Early subscribers must wait for the first Firebase
      // callback — otherwise we'd briefly report `null` before the real
      // auth state arrives, causing a /login flash on page reload.
      if (initialized) {
        callback(currentUser)
      }
      return () => {
        listeners = listeners.filter((cb) => cb !== callback)
      }
    },
  }
}

function mapFirebaseUser(fbUser: FirebaseUser): AuthUser {
  return {
    id: fbUser.uid,
    email: fbUser.email ?? '',
    displayName: fbUser.displayName,
    photoURL: fbUser.photoURL,
    emailVerified: fbUser.emailVerified,
    providerId: fbUser.providerData[0]?.providerId ?? 'firebase',
  }
}

function mapDjangoUser(data: unknown, fbUser: FirebaseUser): AuthUser {
  const u = data as {
    id?: number | string
    email?: string
    first_name?: string
    last_name?: string
  }
  const builtName = u.first_name ? `${u.first_name}${u.last_name ? ' ' + u.last_name : ''}` : null
  return {
    id: String(u.id ?? fbUser.uid),
    email: u.email ?? fbUser.email ?? '',
    displayName: builtName ?? fbUser.displayName,
    photoURL: fbUser.photoURL,
    emailVerified: fbUser.emailVerified,
    providerId: fbUser.providerData[0]?.providerId ?? 'firebase',
  }
}

function toAuthError(error: unknown, overrides?: Record<string, string>): AuthError {
  // Firebase errors carry a `code` like 'auth/invalid-credential'.
  if (error && typeof error === 'object' && 'code' in error) {
    const fbError = error as { code: string; message?: string }
    const message =
      overrides?.[fbError.code] ??
      FIREBASE_MESSAGES[fbError.code] ??
      cleanFirebaseMessage(fbError.message) ??
      'Something went wrong. Please try again.'
    return { code: fbError.code, message }
  }
  // Fall back to backend error shape (DRF / hey-api).
  const parsed = parseApiError(error)
  return { code: `auth/${parsed.status || 'error'}`, message: parsed.message }
}

/**
 * Strip the Firebase SDK's standard envelope from a raw error message:
 *   "Firebase: Error (auth/invalid-credential)." → ""
 *   "Firebase: Password should be at least 6 chars (auth/weak-password)." → "Password should be at least 6 chars"
 */
function cleanFirebaseMessage(message: string | undefined): string | undefined {
  if (!message) return undefined
  const cleaned = message
    .replace(/^Firebase:\s*/i, '')
    .replace(/\s*\(auth\/[^)]+\)\.?\s*$/i, '')
    .trim()
  // If we stripped it down to "Error" or empty, drop it entirely.
  if (!cleaned || cleaned.toLowerCase() === 'error') return undefined
  return cleaned
}

const FIREBASE_MESSAGES: Record<string, string> = {
  // --- Sign-in ---------------------------------------------------------
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'Incorrect email or password.',
  'auth/invalid-email': 'That email address looks invalid.',
  'auth/missing-email': 'Please enter your email.',
  'auth/missing-password': 'Please enter your password.',
  'auth/user-disabled': 'This account has been disabled.',

  // --- Sign-up ---------------------------------------------------------
  'auth/email-already-in-use': 'An account with that email already exists.',
  'auth/weak-password': 'Password is too weak — use at least 8 characters.',
  'auth/operation-not-allowed': 'This sign-in method isn’t enabled. Contact support if this looks wrong.',

  // --- Password reset / change ----------------------------------------
  'auth/expired-action-code': 'This password reset link has expired. Request a new one.',
  'auth/invalid-action-code': 'This password reset link is invalid or has already been used.',
  'auth/requires-recent-login': 'For security, please sign out and sign back in before changing your password.',

  // --- Social / popup -------------------------------------------------
  'auth/popup-closed-by-user': 'Sign-in was cancelled.',
  'auth/cancelled-popup-request': 'Sign-in was cancelled.',
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow popups for this site and try again.',
  'auth/account-exists-with-different-credential':
    'An account with this email already exists with a different sign-in method.',
  'auth/unauthorized-domain': 'This domain isn’t allowed for sign-in. Contact support.',

  // --- Connectivity / quotas ------------------------------------------
  'auth/network-request-failed': 'Network problem. Check your connection and try again.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/timeout': 'The request timed out. Please try again.',
  'auth/internal-error': 'Something went wrong. Please try again.',

  // --- Adapter-level (not from Firebase) ------------------------------
  'auth/unsupported-provider': 'That sign-in method isn’t available.',
  'auth/no-user': 'You need to be signed in to do that.',
}

const CHANGE_PASSWORD_REAUTH_OVERRIDES: Record<string, string> = {
  'auth/invalid-credential': 'Current password is incorrect.',
  'auth/wrong-password': 'Current password is incorrect.',
  'auth/missing-password': 'Please enter your current password.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
}
