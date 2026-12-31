import type { ReactNode } from 'react'
import { Alert, Flex } from '@ui-kit/atoms'
import { useBrand } from '@ui-kit/molecules'
import { AuthScreen } from '../../components/auth-screen'
import { AuthSwitchAction } from '../../components/auth-switch-action'
import { SocialSignIn } from '../../components/social-sign-in'
import { AuthPath } from '../../paths'
import type { SignedUpHandler } from '../../types'
import { EmailStep } from './components/email-step'
import { PasswordStep } from './components/password-step'
import { useLoginPage } from './hooks/use-login-page'

export interface LoginPageProps {
  /** When false, the "Don't have an account? Sign up" action is
   *  hidden — the host app didn't mount the /register route. */
  allowSignUp?: boolean
  /** Override the page heading. Left out, "Sign in to <product>". */
  title?: ReactNode
  /** A line under the heading; none unless given. */
  subtitle?: ReactNode
  /** Called when a social button on this page creates a new account
   *  (a returning user's sign-in does not call this). */
  onSignedUp?: SignedUpHandler
}

/**
 * Signing in: the quick ways first, GitHub as the page's one white button,
 * then email in two steps, the address and then its password, which then
 * has the page to itself.
 */
export default function LoginPage({ allowSignUp = true, title, subtitle, onSignedUp }: LoginPageProps) {
  const page = useLoginPage(onSignedUp)
  const { product } = useBrand()
  const isPasswordStep = page.step === 'password'

  return (
    <AuthScreen
      action={
        allowSignUp && !page.isSignUpInviteOnly ? (
          <AuthSwitchAction prompt="New here?" to={page.buildAuthTo(AuthPath.Register)} label="Create an account" />
        ) : undefined
      }
      title={title ?? `Sign in to ${product}`}
      subtitle={subtitle}
    >
      <Flex direction="column" align="stretch" gap="lg">
        {!isPasswordStep && <SocialSignIn onSuccess={page.onSocialSuccess} isFirstMain />}

        <Flex as="form" onSubmit={page.onSubmit} direction="column" align="stretch" gap="md" noValidate>
          {page.login.isError && <Alert intent="danger">{page.login.error.message}</Alert>}
          {isPasswordStep ? (
            <PasswordStep
              register={page.register}
              email={page.email}
              error={page.errors.password?.message}
              isPending={page.login.isPending}
              onChangeEmail={page.changeEmail}
            />
          ) : (
            <EmailStep register={page.register} error={page.errors.email?.message} isMain={!page.hasQuickWays} />
          )}
        </Flex>
      </Flex>
    </AuthScreen>
  )
}
