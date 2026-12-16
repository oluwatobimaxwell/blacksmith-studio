import { attributionSource, readAttribution } from '../attribution'
import { track } from './catalogue'
import { sendMetaEvent } from './meta-pixel'

/**
 * Business events that matter to both wires at once.
 *
 * Everything else stays vendor-scoped — `catalogue.ts` owns Google
 * Analytics, `meta-pixel.ts` owns Meta — but a handful of moments
 * (signup, eventually paid conversion) are what an ad campaign is
 * actually bought to produce, and both properties need to see them.
 * Small and explicit beats a generic multi-vendor dispatcher for the
 * one event that needs it today.
 */

/** A new account finished registering. Call once, at the mutation's
 *  `onSuccess`, never from the button. `method` rides on both events
 *  so either property can split conversion performance by channel, and
 *  the analytics event carries who sent them. */
export function trackSignedUp(method: string): void {
  const sent = readAttribution()
  track('signed_up', {
    method,
    source: attributionSource(sent),
    ...(sent?.utm_medium ? { medium: sent.utm_medium } : {}),
    ...(sent?.utm_campaign ? { campaign: sent.utm_campaign } : {}),
  })
  sendMetaEvent('CompleteRegistration', { method })
}
