import type { SignupAttributionInputRequest } from '@blacksmith/api'
import { cookieDomain } from '../../shared-cookie'

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const
const UTM_LENGTH = 200
const URL_LENGTH = 500

interface Visit {
  hostname: string
  pathname: string
  search: string
  /** `document.referrer`: empty when the browser keeps it back. */
  referrer: string
}

/** Two hosts belong to us both when they share a registrable domain. */
function isOurs(host: string, ourHost: string): boolean {
  const domain = cookieDomain(host)
  return host === ourHost || (domain !== null && domain === cookieDomain(ourHost))
}

function referringSite(referrer: string, ourHost: string): string {
  try {
    return isOurs(new URL(referrer).hostname, ourHost) ? '' : referrer.slice(0, URL_LENGTH)
  } catch {
    return ''
  }
}

/**
 * Where a visit came from: its UTM parameters, and the site that linked it
 * when that is not one of ours. Null for a visit with neither, such as a
 * direct one or a move between our own pages, which credits nobody.
 */
export function visitAttribution(visit: Visit, now: Date = new Date()): SignupAttributionInputRequest | null {
  const params = new URLSearchParams(visit.search)
  const utm = Object.fromEntries(
    UTM_KEYS.map((key) => [key, (params.get(key) ?? '').trim().slice(0, UTM_LENGTH)]),
  ) as Record<(typeof UTM_KEYS)[number], string>
  const referrer = referringSite(visit.referrer, visit.hostname)
  if (!referrer && !UTM_KEYS.some((key) => utm[key])) return null
  return {
    ...utm,
    referrer,
    landing_path: `${visit.pathname}${visit.search}`.slice(0, URL_LENGTH),
    first_seen_at: now.toISOString(),
  }
}
