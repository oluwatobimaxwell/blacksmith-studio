import type { SignupAttributionInputRequest } from '@blacksmith/api'

/** Who sent a visitor in one word, by the server's rule
 *  (`SignupAttribution.source_from`): the UTM source, else the referring
 *  site's host, else direct. */
export function attributionSource(attribution: SignupAttributionInputRequest | null): string {
  if (attribution?.utm_source) return attribution.utm_source
  try {
    const host = attribution?.referrer ? new URL(attribution.referrer).hostname : ''
    return host.replace(/^www\./, '') || '(direct)'
  } catch {
    return '(direct)'
  }
}
