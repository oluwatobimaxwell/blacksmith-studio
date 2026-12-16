/**
 * The viewer's IANA timezone, or UTC where the browser will not say.
 *
 * Written out inline in three places before this — the meeting
 * scheduler, the auth adapter, and the billing currency picker — each
 * with a slightly different fallback. It is the browser's answer to
 * "where is this person", which several features need and none of them
 * owns.
 */
export function resolveTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}
