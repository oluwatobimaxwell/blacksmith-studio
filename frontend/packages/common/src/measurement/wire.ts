/**
 * The wire to Google Analytics, and nothing else.
 *
 * One module owns the gtag plumbing so the rest of the app never
 * touches `window.dataLayer` or knows the measurement id exists.
 * Everything above this speaks the typed catalogue in `catalogue.ts`;
 * this file only ships what it is handed.
 *
 * Sending is gated on a production build, a configured id, *and* the
 * visitor's analytics consent. A dev server with the id set logs
 * events to the console instead, which is how you check an event
 * fires without teaching the analytics property what our laptops do.
 *
 * The consent check lives here rather than at the call sites: there
 * are a dozen of those and they are added by whoever adds a feature,
 * so a gate they have to remember is a gate that leaks.
 */

import { consentAllows } from '../consent'
import { MEASUREMENT_ID } from './ids'

declare global {
  interface Window {
    dataLayer?: unknown[]
    gtag?: (...args: unknown[]) => void
  }
}

let started = false

function isSending(): boolean {
  return Boolean(MEASUREMENT_ID) && import.meta.env.PROD && consentAllows('analytics')
}

/**
 * Boot gtag and load the script. Safe to call more than once; only
 * the first call does anything. `send_page_view` is off because a SPA
 * navigates without loading documents — `trackPageViews` owns that.
 */
export function initAnalytics(): void {
  if (started || !isSending()) return
  started = true

  window.dataLayer = window.dataLayer ?? []
  // The official snippet pushes the `arguments` object, not an array,
  // and gtag.js distinguishes the two — an arrow function here breaks
  // event delivery silently.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments)
  }
  window.gtag('js', new Date())
  window.gtag('config', MEASUREMENT_ID, { send_page_view: false })

  const script = document.createElement('script')
  script.async = true
  script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`
  document.head.appendChild(script)
}

/** Ship one event, or narrate it in dev. Never throws: analytics must
 *  not be able to break the feature it is watching. */
export function send(name: string, params: Record<string, unknown>): void {
  if (isSending()) {
    window.gtag?.('event', name, params)
    return
  }
  if (import.meta.env.DEV) {
    // eslint-disable-next-line no-console
    console.debug('[analytics]', name, params)
  }
}
