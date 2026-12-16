import { looksLikeAName } from './looks-like-a-name'

/**
 * Pulls a first name out of a user. Prefers the display name, unless it
 * isn't a person's ("The Blacksmith"); falls back to the email
 * local-part; finally returns an empty string so callers can decide
 * their own fallback ("Welcome back, " vs "Welcome back.").
 */
export function getFirstName(displayName?: string | null, email?: string | null): string {
  const first = displayName?.split(' ')[0] ?? ''
  if (looksLikeAName(first)) return first
  return email?.split('@')[0] ?? ''
}
