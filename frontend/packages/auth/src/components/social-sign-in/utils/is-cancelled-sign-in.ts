const CANCELLED = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])

/** Closing the popup is a choice, not a failure worth a red box. */
export function isCancelledSignIn(code: string | undefined): boolean {
  return code !== undefined && CANCELLED.has(code)
}
