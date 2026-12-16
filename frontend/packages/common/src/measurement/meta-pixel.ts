import { consentAllows } from '../consent'
import { PIXEL_ID } from './ids'

interface Fbq {
  (...args: unknown[]): void
  callMethod?: (...args: unknown[]) => void
  queue: unknown[][]
  loaded: boolean
  version: string
}

declare global {
  interface Window {
    fbq?: Fbq
    _fbq?: Fbq
  }
}

let started = false

function isSending(): boolean {
  return Boolean(PIXEL_ID) && import.meta.env.PROD && consentAllows('marketing')
}

export function initMetaPixel(): void {
  if (started || !isSending()) return
  started = true

  if (!window.fbq) {
    const fbq = ((...args: unknown[]) => {
      if (fbq.callMethod) fbq.callMethod.apply(fbq, args)
      else fbq.queue.push(args)
    }) as Fbq
    fbq.queue = []
    fbq.loaded = true
    fbq.version = '2.0'
    window.fbq = fbq
    window._fbq = fbq

    const script = document.createElement('script')
    script.async = true
    script.src = 'https://connect.facebook.net/en_US/fbevents.js'
    document.head.appendChild(script)
  }

  window.fbq('init', PIXEL_ID)
}

export function sendMetaEvent(name: string, params?: Record<string, unknown>): void {
  if (isSending()) {
    window.fbq?.('track', name, params)
    return
  }
  if (import.meta.env.DEV) {
    console.debug('[meta-pixel]', name, params)
  }
}
