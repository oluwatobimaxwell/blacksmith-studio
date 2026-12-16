import { consentAllows, subscribeToConsent } from '../consent'
import { initAnalytics } from './wire'
import { hasMeasurement } from './ids'
import { initMetaPixel } from './meta-pixel'
import { trackPageViews } from './page-views'

/** The slice of the router `trackPageViews` reads. Re-stated rather
 *  than imported so this file does not widen what the module knows. */
type Router = Parameters<typeof trackPageViews>[0]

let watchingPageViews = false

/**
 * Start whatever the visitor has agreed to, and start it again when
 * they change their mind.
 *
 * `initAnalytics` and `initMetaPixel` are both no-ops without the
 * matching consent and both guard against running twice, so calling
 * this on every change is the whole implementation of "turn it on
 * when they accept".
 *
 * Page views wait for the first grant rather than subscribing at
 * boot. The router notifier deduplicates on path, so a view that
 * happened while sending was suppressed would be marked seen and
 * never sent once consent arrived, quietly losing the landing page of
 * every session that accepted.
 *
 * Nothing turns off. A visitor who withdraws consent stops being sent
 * anywhere because `isSending` is false from that moment, and the
 * scripts already on the page are inert without an id to report to.
 */
export function startMeasurement(router: Router): void {
  if (!hasMeasurement()) return
  const run = () => {
    initAnalytics()
    initMetaPixel()
    if (!watchingPageViews && (consentAllows('analytics') || consentAllows('marketing'))) {
      watchingPageViews = true
      trackPageViews(router)
    }
  }

  run()
  subscribeToConsent(run)
}
