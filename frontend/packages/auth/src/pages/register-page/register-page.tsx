import type { ReactNode } from 'react'
import { PRIVACY_URL, TERMS_URL } from '@blacksmith/common'
import { Alert, Button, Flex, PasswordField, Text, TextField } from '@ui-kit/atoms'
import { LegalLink } from '../../components/legal-link'
import { useAuthContext } from '../../components/auth-provider'
import { AuthScreen } from '../../components/auth-screen'
import { AuthSwitchAction } from '../../components/auth-switch-action'
import { SocialSignIn } from '../../components/social-sign-in'
import { AuthPath } from '../../paths'
import type { SignedUpHandler } from '../../types'
import { useRegisterPage } from './hooks/use-register-page'

export interface RegisterPageProps {
  /** Override the page heading. */
  title?: ReactNode
  /** Override the subheading below the title. */
  subtitle?: ReactNode
  /** Called once a new account finishes registering, before the redirect. */
  onSignedUp?: SignedUpHandler
}

/** What an invite-only instance says in place of the subtitle: only the invited email gets an account. */
const INVITE_ONLY_SUBTITLE = 'Accounts here are by invitation. Use the email address your invitation was sent to.'

/** Making an account: the quick ways first, then name, email and a
 *  password, and the one line about the terms. */
export default function RegisterPage({
  title = 'Create your account',
  subtitle = 'Plan, build and review your product with an agent beside your team.',
  onSignedUp,
}: RegisterPageProps) {
  const { register, errors, onSubmit, signUp, buildAuthTo, onSocialSuccess } = useRegisterPage(onSignedUp)
  const { isSignUpInviteOnly } = useAuthContext()

  return (
    <AuthScreen
      action={<AuthSwitchAction prompt="Already have an account?" to={buildAuthTo(AuthPath.Login)} label="Sign in" />}
      title={title}
      subtitle={isSignUpInviteOnly ? INVITE_ONLY_SUBTITLE : subtitle}
      footer={
        // An invite-only instance is someone else's, under their own terms rather than ours.
        isSignUpInviteOnly ? undefined : (
          <Text variant="muted" fontSize="xs">
            By creating an account you agree to our{' '}
            <LegalLink href={TERMS_URL} isInline>
              Terms
            </LegalLink>{' '}
            and{' '}
            <LegalLink href={PRIVACY_URL} isInline>
              Privacy Policy
            </LegalLink>
            .
          </Text>
        )
      }
    >
      <Flex direction="column" align="stretch" gap="lg">
        <SocialSignIn onSuccess={onSocialSuccess} />

        <Flex as="form" onSubmit={onSubmit} direction="column" align="stretch" gap="md" noValidate>
          {signUp.isError && <Alert intent="danger">{signUp.error.message}</Alert>}
          <TextField
            label="Full name"
            placeholder="Your name"
            autoComplete="name"
            size="md"
            autoFocus
            error={errors.displayName?.message}
            {...register('displayName')}
          />
          <TextField
            label="Email"
            type="email"
            placeholder="you@company.com"
            autoComplete="email"
            size="md"
            error={errors.email?.message}
            {...register('email')}
          />
          <PasswordField
            label="Password"
            placeholder="At least 8 characters"
            autoComplete="new-password"
            size="md"
            error={errors.password?.message}
            {...register('password')}
          />
          <Button type="submit" variant="primary" size="md" w="full" isLoading={signUp.isPending}>
            Create account
          </Button>
        </Flex>
      </Flex>
    </AuthScreen>
  )
}
