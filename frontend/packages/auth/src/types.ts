export interface AuthUser {
  id: string
  email: string
  displayName: string | null
  photoURL: string | null
  emailVerified: boolean
  providerId: string
}

export interface AuthError {
  code: string
  message: string
}

export interface AuthResult {
  success: boolean
  user?: AuthUser
  error?: AuthError
  isNewUser?: boolean
}

export type SocialProvider = 'google' | 'github' | 'facebook' | 'apple'

export interface AuthAdapter {
  /** The social sign-ins this adapter offers, in the order the pages show them. */
  socialProviders: readonly OfferedSocialProvider[]
  signInWithEmail(email: string, password: string): Promise<AuthResult>
  signUpWithEmail(email: string, password: string, displayName?: string): Promise<AuthResult>
  signInWithSocial(provider: SocialProvider): Promise<AuthResult>
  sendPasswordResetEmail(email: string): Promise<{ success: boolean; error?: AuthError }>
  confirmPasswordReset(code: string, newPassword: string): Promise<{ success: boolean; error?: AuthError }>
  changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: AuthError }>
  signOut(): Promise<void>
  getCurrentUser(): AuthUser | null
  onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void
}

/** The social sign-ins the pages offer. */
export type OfferedSocialProvider = Extract<SocialProvider, 'google' | 'github'>

/** How a new account was made, for whoever counts sign-ups. */
export type SignUpMethod = 'email' | OfferedSocialProvider

/** Told once when an account is created, never for a returning sign-in. */
export type SignedUpHandler = (user: AuthUser, method: SignUpMethod) => void
