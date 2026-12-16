import type { ReactNode } from 'react'
import type { CoachMarkSide } from '@blacksmith/ui-kit'

/** One thing a tour says, and the element it says it about. */
export interface TourStep {
  /** Matches the `data-tour` attribute on the element. */
  anchor: string
  title: string
  body: ReactNode
  side?: CoachMarkSide
  /** Where this step lives. Given, the tour navigates there before
   *  looking for the anchor; omitted, the step is expected on
   *  whatever page the reader is already on. */
  to?: string
}

export interface TourDefinition {
  /** Stable across releases: it is the primary key of somebody's
   *  progress. Renaming one shows the tour again to everybody. */
  key: string
  steps: TourStep[]
}

/** What a person has seen. Mirrors the API shape, which is
 *  deliberately small enough to be worth mirroring. */
export interface TourProgress {
  tourKey: string
  stepIndex: number
  /** Unset while they are part-way through. Set either way means it
   *  does not start again on its own, which is the only question the
   *  engine asks — the engine never branches on which. The two are
   *  kept apart because a tour people skip and a tour people finish
   *  are different facts, and the store is where that belongs. */
  endedBy?: 'finished' | 'skipped'
}

/**
 * Where progress is kept.
 *
 * An interface rather than a call, because the engine is the same
 * whether the answer lives on a server, in a browser, or in a test's
 * own array. The app that mounts the provider decides.
 */
export interface TourProgressStore {
  /** Everything known so far. Called once when the provider mounts. */
  load(): Promise<TourProgress[]> | TourProgress[]
  /** Where they are now. Failures are the store's business, not the
   *  tour's — a tour must not stop because a write did. */
  save(progress: TourProgress): void | Promise<void>
}
