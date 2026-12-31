import type { AuthAdapter, AuthResult } from '@blacksmith/auth'

/** Nobody signed in, for the sign-in pages: they draw as a visitor sees them, and nothing anyone types goes anywhere. */
export function signedOutAuthAdapter(): AuthAdapter {
  const refused: AuthResult = {
    success: false,
    error: { code: 'probe/signed-out', message: 'The probe signs nobody in.' },
  }
  return {
    socialProviders: ['github', 'google'],
    signInWithEmail: async () => refused,
    signUpWithEmail: async () => refused,
    signInWithSocial: async () => refused,
    sendPasswordResetEmail: async () => ({ success: true }),
    confirmPasswordReset: async () => ({ success: true }),
    changePassword: async () => refused,
    signOut: async () => undefined,
    getCurrentUser: () => null,
    onAuthStateChanged: (callback) => {
      callback(null)
      return () => undefined
    },
  }
}
