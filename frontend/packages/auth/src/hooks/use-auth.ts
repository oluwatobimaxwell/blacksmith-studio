import { useDeliveredMutation, type DeliveredMutation } from '@blacksmith/api'
import { useQueryClient } from '@tanstack/react-query'
import { useAuthContext } from '../components/auth-provider'
import type { AuthError, AuthUser, SocialProvider } from '../types'

/** An auth action's mutation: every call hears its own answer in `mutate`'s `onSuccess`, `onError` or `onSettled`, even
 *  after the page that asked is gone, as signing out can unmount it. */
type AuthMutation<TData, TVariables> = DeliveredMutation<TData, AuthError, TVariables, unknown>

export interface LoginVars {
  email: string
  password: string
}

export interface RegisterVars {
  email: string
  password: string
  displayName?: string
}

export interface ConfirmPasswordResetVars {
  oobCode: string
  newPassword: string
}

export interface ChangePasswordVars {
  currentPassword: string
  newPassword: string
}

export interface UseAuth {
  /** Currently signed-in user (or null). */
  user: AuthUser | null
  /** True until the adapter resolves its initial auth state. */
  isLoading: boolean
  /** Convenience: `!!user`. */
  isAuthenticated: boolean

  /** Sign in with email + password. `mutate({ email, password }, { onSuccess })` */
  login: AuthMutation<AuthUser, LoginVars>
  /** Create an account with email + password (+ optional displayName). */
  register: AuthMutation<AuthUser, RegisterVars>
  /** Sign in with a social provider via popup: `mutate('github')`.
   *  Resolved data carries `isNewUser`, since Firebase silently creates
   *  the account on first sign-in — there is no separate "register with
   *  GitHub" action to distinguish it from a returning user. */
  signInWithSocial: AuthMutation<AuthUser & { isNewUser: boolean }, SocialProvider>
  /** Send a password-reset email. `mutate(email, { onSuccess })` */
  sendPasswordResetEmail: AuthMutation<void, string>
  /** Confirm a password reset using the oobCode from the email link. */
  confirmPasswordReset: AuthMutation<void, ConfirmPasswordResetVars>
  /** Change the password for the currently signed-in user. */
  changePassword: AuthMutation<void, ChangePasswordVars>
  /** Sign out. `mutate()` (no args). */
  logout: AuthMutation<void, void>
}

/**
 * Auth state + react-query mutations for every async auth action.
 *
 * @example
 *   const { login } = useAuth()
 *   login.mutate(
 *     { email, password },
 *     { onSuccess: () => navigate('/dashboard') },
 *   )
 *
 *   <Button isLoading={login.isPending}>Sign In</Button>
 *   {login.isError && <Alert intent="danger">{login.error.message}</Alert>}
 */
export function useAuth(): UseAuth {
  const { user, loading, adapter } = useAuthContext()
  const queryClient = useQueryClient()

  const login = useDeliveredMutation<AuthUser, AuthError, LoginVars>({
    mutationKey: ['auth', 'login'],
    mutationFn: async ({ email, password }) => {
      const result = await adapter.signInWithEmail(email, password)
      if (!result.success || !result.user) throw asAuthError(result.error)
      return result.user
    },
  })

  const register = useDeliveredMutation<AuthUser, AuthError, RegisterVars>({
    mutationKey: ['auth', 'register'],
    mutationFn: async ({ email, password, displayName }) => {
      const result = await adapter.signUpWithEmail(email, password, displayName)
      if (!result.success || !result.user) throw asAuthError(result.error)
      return result.user
    },
  })

  const signInWithSocial = useDeliveredMutation<AuthUser & { isNewUser: boolean }, AuthError, SocialProvider>({
    mutationKey: ['auth', 'signInWithSocial'],
    mutationFn: async (provider) => {
      const result = await adapter.signInWithSocial(provider)
      if (!result.success || !result.user) throw asAuthError(result.error)
      return { ...result.user, isNewUser: result.isNewUser ?? false }
    },
  })

  const sendPasswordResetEmail = useDeliveredMutation<void, AuthError, string>({
    mutationKey: ['auth', 'sendPasswordResetEmail'],
    mutationFn: async (email) => {
      const result = await adapter.sendPasswordResetEmail(email)
      if (!result.success) throw asAuthError(result.error)
    },
  })

  const confirmPasswordReset = useDeliveredMutation<void, AuthError, ConfirmPasswordResetVars>({
    mutationKey: ['auth', 'confirmPasswordReset'],
    mutationFn: async ({ oobCode, newPassword }) => {
      const result = await adapter.confirmPasswordReset(oobCode, newPassword)
      if (!result.success) throw asAuthError(result.error)
    },
  })

  const changePassword = useDeliveredMutation<void, AuthError, ChangePasswordVars>({
    mutationKey: ['auth', 'changePassword'],
    mutationFn: async ({ currentPassword, newPassword }) => {
      const result = await adapter.changePassword(currentPassword, newPassword)
      if (!result.success) throw asAuthError(result.error)
    },
  })

  const logout = useDeliveredMutation<void, AuthError, void>({
    mutationKey: ['auth', 'logout'],
    mutationFn: async () => {
      await adapter.signOut()
      queryClient.clear()
    },
  })

  return {
    user,
    isLoading: loading,
    isAuthenticated: !!user,
    login,
    register,
    signInWithSocial,
    sendPasswordResetEmail,
    confirmPasswordReset,
    changePassword,
    logout,
  }
}

function asAuthError(error: AuthError | undefined): AuthError {
  return error ?? { code: 'auth/error', message: 'Something went wrong.' }
}
