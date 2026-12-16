import { Link as RouterLink } from 'react-router-dom'
import type { ReactNode } from 'react'
import { Alert, Button, Flex, Link, PasswordField, TextField } from '@ui-kit/atoms'
import { useAuthContext } from '../../components/auth-provider'
import { AuthScreen } from '../../components/auth-screen'
import { AuthSwitchAction } from '../../components/auth-switch-action'
import { SocialSignIn } from '../../components/social-sign-in'
import { AuthPath } from '../../paths'
import type { SignedUpHandler } from '../../types'
import { useLoginPage } from './hooks/use-login-page'

export interface LoginPageProps {
  /** When false, the "Don't have an account? Sign up" action is
   *  hidden — the host app didn't mount the /register route. */
  allowSignUp?: boolean
  /** Override the page heading. */
  title?: ReactNode
  /** Override the subheading below the title. */
  subtitle?: ReactNode
  /** Called when a social button on this page creates a new account
   *  (a returning user's sign-in does not call this). */
  onSignedUp?: SignedUpHandler
}

/**
 * Signing in: the quick ways first, GitHub then Google, then email and
 * password under them. The panel beside it is what is waiting inside.
 */
export default function LoginPage({
  allowSignUp = true,
  title = 'Welcome back',
  subtitle = 'Sign in to pick up where you left off.',
  onSignedUp,
}: LoginPageProps) {
  const { register, errors, onSubmit, login, buildAuthTo, onSocialSuccess } = useLoginPage(onSignedUp)
  const { isSignUpInviteOnly } = useAuthContext()

  return (
    <AuthScreen
      action={
        allowSignUp && !isSignUpInviteOnly ? (
          <AuthSwitchAction prompt="New here?" to={buildAuthTo(AuthPath.Register)} label="Create an account" />
        ) : undefined
      }
      title={title}
      subtitle={subtitle}
    >
      <Flex direction="column" align="stretch" gap="lg">
        <SocialSignIn onSuccess={onSocialSuccess} />

        <Flex as="form" onSubmit={onSubmit} direction="column" align="stretch" gap="md" noValidate>
          {login.isError && <Alert intent="danger">{login.error.message}</Alert>}
          <TextField
            label="Email"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            size="lg"
            autoFocus
            error={errors.email?.message}
            {...register('email')}
          />
          <Flex direction="column" align="stretch" gap="sm">
            <PasswordField
              label="Password"
              placeholder="Your password"
              autoComplete="current-password"
              size="lg"
              error={errors.password?.message}
              {...register('password')}
            />
            <Link as={RouterLink} to={AuthPath.ForgotPassword} fontSize="sm" fontWeight={500} alignSelf="flex-end">
              Forgot your password?
            </Link>
          </Flex>
          <Button type="submit" variant="primary" size="lg" w="full" isLoading={login.isPending}>
            Sign in
          </Button>
        </Flex>
      </Flex>
    </AuthScreen>
  )
}
