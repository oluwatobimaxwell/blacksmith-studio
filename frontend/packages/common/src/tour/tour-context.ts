import { createContext, useContext } from 'react'
import type { TourDefinition, TourStep } from './types'

export interface ActiveTour {
  tour: TourDefinition
  step: TourStep
  stepIndex: number
  total: number
  /** False on the first step, where there is nothing behind. */
  canGoBack: boolean
}

export interface TourApi {
  /** The step on screen, or `null` when nothing is running. */
  active: ActiveTour | null
  /** Run it from the top, whether or not it has been seen. What a
   *  "Take the tour" control calls. */
  start: (tourKey: string) => void
  /** Run it only if this person has neither finished nor skipped it,
   *  and only if nothing else is running. What a page calls on
   *  arrival. Resumes where they stopped. */
  startIfUnseen: (tourKey: string) => void
  next: () => void
  /** The step before, or nothing on the first one. */
  back: () => void
  skip: () => void
  /** Finished or skipped. `false` while progress is still loading, so
   *  nothing starts twice on a slow connection. */
  isDone: (tourKey: string) => boolean
  isReady: boolean
}

const NOT_MOUNTED: TourApi = {
  active: null,
  start: () => {},
  startIfUnseen: () => {},
  next: () => {},
  back: () => {},
  skip: () => {},
  isDone: () => true,
  isReady: false,
}

export const TourContext = createContext<TourApi>(NOT_MOUNTED)

/**
 * The tour, from anywhere under the provider.
 *
 * Safe without one: every method is a no-op and `isDone` answers
 * true, so a page that offers to start a tour in an app that has not
 * mounted the provider renders nothing rather than throwing.
 */
export function useTour(): TourApi {
  return useContext(TourContext)
}
