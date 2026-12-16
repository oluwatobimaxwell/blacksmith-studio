import type { BrowserPermission } from '../../../notifications'

/** What the browser notifications setting says, by what this browser has answered. */
export const BROWSER_COPY: Record<BrowserPermission, string> = {
  default: 'Show your notifications on this computer as they arrive, even when you are in another tab.',
  granted: 'On in this browser. Your notifications show on this computer as they arrive.',
  denied: "This browser blocks notifications from this site. Allow them in the browser's settings, then come back.",
  unsupported: 'This browser cannot show notifications.',
}
