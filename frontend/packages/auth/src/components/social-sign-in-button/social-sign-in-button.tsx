import { type ReactElement } from 'react'
import { Github } from 'lucide-react'
import { Button, type ButtonSize } from '@ui-kit/atoms'
import type { OfferedSocialProvider } from '../../types'
import { GoogleGlyph } from './google-glyph'

export type SocialProviderId = OfferedSocialProvider

export interface SocialSignInButtonProps {
  provider: SocialProviderId
  onClick: () => void
  /** This provider's sign-in is under way. */
  isLoading?: boolean
  /** Another provider's sign-in is under way. */
  isDisabled?: boolean
  /** The page's main way in: the one white button. */
  isMain?: boolean
  /** Matches the form's submit button, which is `md` on every auth page. */
  size?: ButtonSize
}

const PROVIDER_LABELS: Record<SocialProviderId, string> = {
  github: 'Continue with GitHub',
  google: 'Continue with Google',
}

const PROVIDER_ICONS: Record<SocialProviderId, ReactElement> = {
  github: <Github size={16} aria-hidden />,
  google: <GoogleGlyph />,
}

/** One social sign-in, branded. The block it sits in runs the sign-in, so
 *  every button and its error share one attempt. */
export function SocialSignInButton({
  provider,
  onClick,
  isLoading,
  isDisabled,
  isMain,
  size = 'md',
}: SocialSignInButtonProps) {
  return (
    <Button
      type="button"
      variant={isMain ? 'primary' : 'secondary'}
      w="full"
      size={size}
      leftIcon={PROVIDER_ICONS[provider]}
      isLoading={isLoading}
      isDisabled={isDisabled}
      onClick={onClick}
    >
      {PROVIDER_LABELS[provider]}
    </Button>
  )
}
