import type { AuthUser, SignedUpHandler } from '../../types'
import type { SocialProviderId } from '../../components/social-sign-in-button'

/** After a social sign-in: report it as a sign-up only when it made the
 *  account (Firebase creates one silently on first use), then move on. */
export function socialSignInSuccess(onSignedUp: SignedUpHandler | undefined, goNext: () => void) {
  return ({ user, isNewUser, provider }: { user: AuthUser; isNewUser: boolean; provider: SocialProviderId }) => {
    if (isNewUser) onSignedUp?.(user, provider)
    goNext()
  }
}
