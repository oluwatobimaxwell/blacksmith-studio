import { SiteApiError } from './api'

/** Why a dedicated-setup request did not go, in a sentence. */
export function dedicatedErrorText(error: unknown): string {
  if (error instanceof SiteApiError && error.status === 429) {
    return 'Too many messages from here just now. Try again in an hour.'
  }
  if (error instanceof SiteApiError && error.status === 400) {
    return 'Something in the form needs another look. Check your email address and try again.'
  }
  return "We couldn't send that just now. Try again in a moment."
}
