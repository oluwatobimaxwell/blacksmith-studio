// Public router barrel
export { createAuthRoutes } from './routes'
export type { AuthPagesOptions, CreateAuthRoutesOptions } from './routes'
export { AuthPath, buildAuthPath } from './paths'

// Redirect helpers
export { REDIRECT_PARAM, sanitizeRedirectPath, useRedirectAfterAuth } from './redirect'

// Components
export { AuthProvider, useAuthContext } from './components/auth-provider'
export { Auth } from './components/auth'
export type { AuthProps } from './components/auth'
export { AuthGuard } from './components/auth-guard'
export { AuthLayout } from './components/auth-layout/auth-layout'
export type { PanelStory } from './components/auth-layout/panel-story'
export type { AuthTestimonial } from './components/auth-quote'

// Hooks
export { useAuth } from './hooks/use-auth'
export { useAuthUser, type UseAuthUserResult } from './hooks/use-auth-user'

// Adapters
export { createFirebaseAuthAdapter, createPasswordAuthAdapter } from './adapter'
export type { FirebaseAuthAdapterConfig } from './adapter'

// Types
export type { AuthAdapter, AuthError, AuthResult, AuthUser, SocialProvider } from './types'
