import type { SignupAttributionInputRequest } from '@blacksmith/api'
import { readSharedCookie, writeSharedCookie } from '../shared-cookie'
import { visitAttribution } from './utils/visit-attribution'

/**
 * Where a visitor came from, kept on our shared domain from the first visit
 * that named a source until they register, when it goes to the server with
 * the sign-up. The first visit gets the credit: once kept, later visits
 * never overwrite it.
 */

const COOKIE_NAME = 'bx_attribution'
/** Ninety days: long enough for a visitor who comes back later to sign up. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 90

/** The kept source, or null when this browser has none. */
export function readAttribution(): SignupAttributionInputRequest | null {
  const raw = readSharedCookie(COOKIE_NAME)
  if (!raw) return null
  try {
    return JSON.parse(raw) as SignupAttributionInputRequest
  } catch {
    return null
  }
}

/** Keeps where this visit came from, unless an earlier visit already named a source. */
export function captureAttribution(): void {
  if (typeof window === 'undefined' || readAttribution()) return
  const { hostname, pathname, search } = window.location
  const attribution = visitAttribution({ hostname, pathname, search, referrer: document.referrer })
  if (attribution) writeSharedCookie(COOKIE_NAME, JSON.stringify(attribution), MAX_AGE_SECONDS)
}
