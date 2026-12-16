/**
 * Where the consent answer lives, and the only thing that writes it.
 *
 * A cookie rather than `localStorage`, because the marketing site and
 * the app are different origins on the same registrable domain. A
 * choice made on the website has to be the choice the app honours, or
 * the visitor is asked twice and the second answer silently overrides
 * the first.
 *
 * Framework-free on purpose: the React surfaces read it through
 * `useConsent`, and the measurement wiring reads `consentAllows`
 * directly at the point it would otherwise fire. Nothing needs a
 * provider mounted above it to find out whether it may send.
 */

import { readSharedCookie, writeSharedCookie } from '../shared-cookie'
import { ACCEPT_ALL, REJECT_NON_ESSENTIAL, type ConsentChoice, type ConsentSnapshot } from './types'

const COOKIE_NAME = 'bx_consent'
const COOKIE_VERSION = 1

/** Six months. Long enough not to nag, short enough that a stale
 *  answer is re-asked rather than inherited indefinitely. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 182

const DEFERRED_KEY = 'bx.consent.deferred'

interface StoredConsent {
  v: number
  analytics: boolean
  marketing: boolean
  at: string
}

function readCookie(): ConsentChoice | null {
  const raw = readSharedCookie(COOKIE_NAME)
  if (!raw) return null
  try {
    const stored = JSON.parse(raw) as StoredConsent
    if (stored.v !== COOKIE_VERSION) return null
    return {
      analytics: stored.analytics === true,
      marketing: stored.marketing === true,
    }
  } catch {
    // A cookie we cannot read is a cookie nobody answered. Asking
    // again is the safe direction; assuming consent is not.
    return null
  }
}

function writeCookie(choice: ConsentChoice): void {
  const stored: StoredConsent = {
    v: COOKIE_VERSION,
    analytics: choice.analytics,
    marketing: choice.marketing,
    at: new Date().toISOString(),
  }
  writeSharedCookie(COOKIE_NAME, JSON.stringify(stored), MAX_AGE_SECONDS)
}

function readDeferred(): boolean {
  try {
    return window.sessionStorage.getItem(DEFERRED_KEY) === '1'
  } catch {
    return false
  }
}

function writeDeferred(): void {
  try {
    window.sessionStorage.setItem(DEFERRED_KEY, '1')
  } catch {
    // Private windows and blocked site data both throw here. Losing
    // the dismissal means the bar returns on the next page, which is
    // the harmless half of this failure.
  }
}

const SERVER_SNAPSHOT: ConsentSnapshot = {
  ready: false,
  choice: null,
  deferred: false,
}

let snapshot: ConsentSnapshot = SERVER_SNAPSHOT
let hydrated = false
const listeners = new Set<() => void>()

/**
 * Reads the browser on first call and caches the result, because
 * `useSyncExternalStore` compares snapshots by identity and would
 * loop forever on a fresh object per call.
 */
export function getConsentSnapshot(): ConsentSnapshot {
  if (!hydrated && typeof document !== 'undefined') {
    hydrated = true
    snapshot = { ready: true, choice: readCookie(), deferred: readDeferred() }
  }
  return snapshot
}

export function getServerConsentSnapshot(): ConsentSnapshot {
  return SERVER_SNAPSHOT
}

export function subscribeToConsent(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function publish(next: ConsentSnapshot): void {
  hydrated = true
  snapshot = next
  for (const listener of listeners) listener()
}

export function setConsent(choice: ConsentChoice): void {
  writeCookie(choice)
  publish({ ready: true, choice, deferred: false })
}

export function acceptAllConsent(): void {
  setConsent(ACCEPT_ALL)
}

export function rejectNonEssentialConsent(): void {
  setConsent(REJECT_NON_ESSENTIAL)
}

/** Close the notice without answering. Nothing is granted, and the
 *  question returns on the next visit. */
export function deferConsent(): void {
  writeDeferred()
  publish({ ...getConsentSnapshot(), deferred: true })
}

/** The one question the measurement code asks. */
export function consentAllows(category: keyof ConsentChoice): boolean {
  return getConsentSnapshot().choice?.[category] === true
}

/** Test seam. Nothing in the app calls this. */
export function resetConsentForTests(): void {
  hydrated = false
  snapshot = SERVER_SNAPSHOT
  listeners.clear()
}
