import { Alert, Flex } from '@ui-kit/atoms'
import { OrDivider } from '@ui-kit/molecules'
import { useAuth } from '../../hooks/use-auth'
import type { AuthUser } from '../../types'
import { SocialSignInButton, type SocialProviderId } from '../social-sign-in-button'
import { isCancelledSignIn } from './utils/is-cancelled-sign-in'

const PROVIDERS: SocialProviderId[] = ['github', 'google']

interface SocialSignInProps {
  onSuccess: (result: { user: AuthUser; isNewUser: boolean; provider: SocialProviderId }) => void
}

/**
 * The quick ways in, first on the sign-in pages: GitHub, which most
 * people here already use and the product connects to anyway, then
 * Google; what went wrong, under them; then the line down to email.
 *
 * One sign-in for both buttons, run here: `useAuth()` makes a fresh one
 * per call, so the error shown has to come from the same one they press.
 */
export function SocialSignIn({ onSuccess }: SocialSignInProps) {
  const { signInWithSocial } = useAuth()
  const { error, isPending, variables } = signInWithSocial

  return (
    <Flex direction="column" align="stretch" gap="md">
      {PROVIDERS.map((provider) => (
        <SocialSignInButton
          key={provider}
          provider={provider}
          isLoading={isPending && variables === provider}
          isDisabled={isPending && variables !== provider}
          onClick={() =>
            signInWithSocial.mutate(provider, {
              onSuccess: ({ isNewUser, ...user }) => onSuccess({ user, isNewUser, provider }),
            })
          }
        />
      ))}
      {error && !isCancelledSignIn(error.code) && <Alert intent="danger">{error.message}</Alert>}
      <OrDivider label="or with email" />
    </Flex>
  )
}
