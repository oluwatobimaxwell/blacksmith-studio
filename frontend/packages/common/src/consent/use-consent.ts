import { useSyncExternalStore } from 'react'
import {
  acceptAllConsent,
  deferConsent,
  getConsentSnapshot,
  getServerConsentSnapshot,
  rejectNonEssentialConsent,
  setConsent,
  subscribeToConsent,
} from './store'
import type { ConsentChoice, ConsentSnapshot } from './types'

export interface UseConsentResult extends ConsentSnapshot {
  acceptAll: () => void
  rejectNonEssential: () => void
  save: (choice: ConsentChoice) => void
  defer: () => void
}

/**
 * The consent answer, and the four ways to change it.
 *
 * Every action is a module-level function, so the identities are
 * stable and nothing downstream needs memoising to avoid re-rendering.
 */
export function useConsent(): UseConsentResult {
  const snapshot = useSyncExternalStore(subscribeToConsent, getConsentSnapshot, getServerConsentSnapshot)

  return {
    ...snapshot,
    acceptAll: acceptAllConsent,
    rejectNonEssential: rejectNonEssentialConsent,
    save: setConsent,
    defer: deferConsent,
  }
}
