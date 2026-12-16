import { SiteApiError } from './api'

export function waitlistErrorText(error: unknown): string {
  if (error instanceof SiteApiError && error.status === 429) {
    return 'Too many signups from here just now. Try again in an hour.'
  }
  if (error instanceof SiteApiError && error.status === 400) {
    return "That email address doesn't look right. Check it and try again."
  }
  return "We couldn't add you just now. Try again in a moment."
}
