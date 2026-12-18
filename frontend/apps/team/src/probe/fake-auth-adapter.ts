import type { AuthAdapter, AuthResult, AuthUser } from '@blacksmith/auth'

/** Whoever the probe is signed in as: always signed in, never asked anything. */
export function fakeAuthAdapter(user: AuthUser): AuthAdapter {
  const ok: AuthResult = { success: true, user }
  return {
    socialProviders: ['github', 'google'],
    signInWithEmail: async () => ok,
    signUpWithEmail: async () => ok,
    signInWithSocial: async () => ok,
    sendPasswordResetEmail: async () => ({ success: true }),
    confirmPasswordReset: async () => ({ success: true }),
    changePassword: async () => ({ success: true }),
    signOut: async () => undefined,
    getCurrentUser: () => user,
    onAuthStateChanged: (callback) => {
      callback(user)
      return () => undefined
    },
  }
}
