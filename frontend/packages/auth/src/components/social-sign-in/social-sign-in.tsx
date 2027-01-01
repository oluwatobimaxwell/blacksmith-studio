import { Alert, Flex } from '@ui-kit/atoms'
import { OrDivider } from '@ui-kit/molecules'
import { useAuth } from '../../hooks/use-auth'
import { useAuthContext } from '../auth-provider'
import type { AuthUser } from '../../types'
import { SocialSignInButton, type SocialProviderId } from '../social-sign-in-button'
import { isCancelledSignIn } from './utils/is-cancelled-sign-in'

interface SocialSignInProps {
  onSuccess: (result: { user: AuthUser; isNewUser: boolean; provider: SocialProviderId }) => void
  /** The first way in is the page's one white button, where nothing else on it is. */
  isFirstMain?: boolean
}

/**
 * The quick ways in, first on the sign-in pages: GitHub, which most
 * people here already use and the product connects to anyway, then
 * Google; what went wrong, under them; then the line down to email.
 *
 * One sign-in for both buttons, run here: `useAuth()` makes a fresh one
 * per call, so the error shown has to come from the same one they press.
 * Nothing at all where the sign-in offers none, as Studio's own accounts.
 */
export function SocialSignIn({ onSuccess, isFirstMain }: SocialSignInProps) {
  const { signInWithSocial } = useAuth()
  const { adapter } = useAuthContext()
  const { error, isPending, variables } = signInWithSocial
  if (adapter.socialProviders.length === 0) return null

  return (
    <Flex direction="column" align="stretch" gap="sm">
      {adapter.socialProviders.map((provider, index) => (
        <SocialSignInButton
          key={provider}
          provider={provider}
          isMain={isFirstMain && index === 0}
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
      <OrDivider label="or" isPlain pt="xs" />
    </Flex>
  )
}
