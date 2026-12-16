/**
 * Pulls a 1–2 letter avatar fallback out of a user. Prefers the display
 * name; falls back to the email local-part; finally falls back to 'U'.
 *
 *   { displayName: 'Tobi Sholanke' } → 'TS'
 *   { email: 'tobi@example.com' }    → 'T'
 */
export function getInitials(displayName?: string | null, email?: string | null): string {
  if (displayName) {
    const [first = '', last = ''] = displayName.split(' ')
    return ((first[0] ?? '') + (last[0] ?? '')).toUpperCase() || 'U'
  }
  return email?.[0]?.toUpperCase() || 'U'
}
