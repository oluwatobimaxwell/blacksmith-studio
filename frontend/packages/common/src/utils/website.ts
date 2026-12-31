/**
 * Links out to the marketing site.
 *
 * Terms, privacy and support are pages on the website, not routes in
 * any app. Writing them as `<Link to="/terms">` — which is what the
 * auth pages did — makes react-router look for a route that does not
 * exist and lands the user on the not-found page instead of the
 * document they were asked to agree to.
 *
 * `VITE_WEBSITE_URL` lets each environment point at its own host so a
 * staging build does not send people to production.
 */

const FALLBACK = 'http://localhost:3000'

export const WEBSITE_URL: string = import.meta.env?.VITE_WEBSITE_URL || FALLBACK

/** Absolute URL for a website path — `websiteUrl('/terms')`. */
export function websiteUrl(path: string): string {
  const base = WEBSITE_URL.replace(/\/$/, '')
  return `${base}${path.startsWith('/') ? path : `/${path}`}`
}

export const TERMS_URL = websiteUrl('/terms')
export const PRIVACY_URL = websiteUrl('/privacy')
// The website has no `/support`; contact is where that goes.
export const SUPPORT_URL = websiteUrl('/contact')
/** Running Studio on a server of one's own. */
export const SELF_HOST_URL = websiteUrl('/self-host')
