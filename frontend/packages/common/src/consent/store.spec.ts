import { beforeEach, describe, expect, it } from 'vitest'
import {
  acceptAllConsent,
  consentAllows,
  deferConsent,
  getConsentSnapshot,
  rejectNonEssentialConsent,
  resetConsentForTests,
  setConsent,
} from './store'

function clearBrowserState(): void {
  document.cookie = 'bx_consent=; Path=/; Max-Age=0'
  window.sessionStorage.clear()
  resetConsentForTests()
}

describe('consent store', () => {
  beforeEach(clearBrowserState)

  it('should report nobody has answered when there is no cookie', () => {
    const snapshot = getConsentSnapshot()

    expect(snapshot.ready).toBe(true)
    expect(snapshot.choice).toBeNull()
    expect(snapshot.deferred).toBe(false)
  })

  it('should survive a reload by reading the answer back off the cookie', () => {
    setConsent({ analytics: true, marketing: false })
    resetConsentForTests()

    expect(getConsentSnapshot().choice).toEqual({
      analytics: true,
      marketing: false,
    })
  })

  it('should treat a cookie from an older schema as unanswered', () => {
    /* The categories are what the cookie means. Reading v1 values into
     * a v2 schema would grant whatever the new fields default to,
     * which is consent nobody gave. */
    document.cookie = `bx_consent=${encodeURIComponent(
      JSON.stringify({ v: 0, analytics: true, marketing: true }),
    )}; Path=/`
    resetConsentForTests()

    expect(getConsentSnapshot().choice).toBeNull()
  })

  it('should treat an unreadable cookie as unanswered rather than as consent', () => {
    document.cookie = 'bx_consent=not-json; Path=/'
    resetConsentForTests()

    expect(getConsentSnapshot().choice).toBeNull()
  })

  it('should grant nothing when the notice is closed without an answer', () => {
    deferConsent()

    expect(getConsentSnapshot().choice).toBeNull()
    expect(getConsentSnapshot().deferred).toBe(true)
    expect(consentAllows('analytics')).toBe(false)
    expect(consentAllows('marketing')).toBe(false)
  })

  it('should keep the dismissal for the tab but not for the next visit', () => {
    deferConsent()
    resetConsentForTests()

    // sessionStorage is what a reload keeps and a new visit does not.
    expect(getConsentSnapshot().deferred).toBe(true)

    window.sessionStorage.clear()
    resetConsentForTests()
    expect(getConsentSnapshot().deferred).toBe(false)
  })

  it('should allow both categories after accepting all', () => {
    acceptAllConsent()

    expect(consentAllows('analytics')).toBe(true)
    expect(consentAllows('marketing')).toBe(true)
  })

  it('should allow neither category after rejecting non-essential', () => {
    acceptAllConsent()
    rejectNonEssentialConsent()

    expect(consentAllows('analytics')).toBe(false)
    expect(consentAllows('marketing')).toBe(false)
  })

  it('should record a rejection rather than leaving the question open', () => {
    /* A reject that stored nothing would be indistinguishable from
     * never having asked, and the bar would come back on every page. */
    rejectNonEssentialConsent()
    resetConsentForTests()

    expect(getConsentSnapshot().choice).toEqual({
      analytics: false,
      marketing: false,
    })
  })
})
