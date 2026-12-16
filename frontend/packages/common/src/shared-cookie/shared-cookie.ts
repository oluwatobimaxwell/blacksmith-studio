/**
 * Cookies the marketing site and the app share. They are different origins
 * on one registrable domain, so a cookie written for that domain is read on
 * both: the consent answer, and where a visitor came from.
 */

/**
 * The domain a shared cookie is written for, or null to let the browser
 * scope it to this host.
 *
 * Last two labels, which is right for `blacksmithexp.dev` and for every
 * host under it. It would be wrong under a multi-label public suffix such
 * as `co.uk`, where the browser rejects the cookie outright; that is a full
 * public-suffix list away and we do not own such a domain.
 */
export function cookieDomain(hostname: string): string | null {
  if (!hostname || hostname === 'localhost') return null
  if (hostname.startsWith('[')) return null
  if (/^\d+\.\d+\.\d+\.\d+$/.test(hostname)) return null
  const labels = hostname.split('.')
  if (labels.length < 2) return null
  return `.${labels.slice(-2).join('.')}`
}

/** A shared cookie's value, decoded, or null when it is not set. */
export function readSharedCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]*)`))
  if (!match?.[1]) return null
  try {
    return decodeURIComponent(match[1])
  } catch {
    return null
  }
}

/** Writes a cookie every one of our hosts can read. */
export function writeSharedCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === 'undefined') return
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', `Max-Age=${maxAgeSeconds}`, 'SameSite=Lax']
  const domain = cookieDomain(window.location.hostname)
  if (domain) parts.push(`Domain=${domain}`)
  if (window.location.protocol === 'https:') parts.push('Secure')
  document.cookie = parts.join('; ')
}
