import { Banner, type BannerProps } from '@blacksmith/ui-kit'
import { useBannerDismissal } from './use-banner-dismissal'

interface Props extends Omit<BannerProps, 'onDismiss'> {
  /** Names the *occasion*, not the banner — see `useBannerDismissal`.
   *  `null` while the occasion is not known yet, which renders the
   *  banner undismissable rather than dismissing every occasion at
   *  once under one key. */
  dismissKey: string | null
}

/**
 * A banner that can be put away, and stays away for the session.
 *
 * Three coordinated lines otherwise: call the hook, return `null` when
 * it says dismissed, pass `dismiss` down. Forgetting the middle one
 * renders a × that does nothing, and in the low-credits banner it sat
 * behind two earlier returns where the omission would have been easy
 * to miss. Here it cannot be half-done.
 */
export function DismissibleBanner({ dismissKey, ...banner }: Props) {
  const { isDismissed, dismiss } = useBannerDismissal(dismissKey)
  if (isDismissed) return null
  return <Banner {...banner} onDismiss={dismiss} />
}
