import { useCallback } from 'react'
import { useSessionStorage } from '@blacksmith/ui-kit'

const PREFIX = 'banner-dismissed'

/**
 * Whether this banner has been put away, remembered for the session.
 *
 * The session and not `localStorage`, because a × on a banner means
 * "not right now", not "never again". Persisting it forever turns one
 * click into a permanent decision about a condition that is still
 * true — somebody clears a nag on a Tuesday and never learns their
 * account is still disconnected. Closing the tab re-arms it, which is
 * the lifetime the click actually asked for.
 *
 * The key names the *occasion*, not the banner — `challenge-join:
 * proof-sprint`, not `challenge-join`. Keyed on itself, a banner
 * dismissed once is silent for the rest of the session about every
 * later occasion too: the next challenge, a different GitHub failure,
 * the balance going from low to empty.
 *
 * `null` disables the hook, for a banner whose occasion is not known
 * yet — the same convention `useSessionStorage` already uses.
 */
export function useBannerDismissal(key: string | null) {
  const [dismissed, setDismissed] = useSessionStorage<boolean>(key ? `${PREFIX}:${key}` : null, false)

  const dismiss = useCallback(() => setDismissed(true), [setDismissed])

  return { isDismissed: dismissed, dismiss }
}
