import type { TourProgress, TourProgressStore } from './types'

/**
 * Progress kept in a variable.
 *
 * What a test uses, and what an app without a backend for this can
 * mount in the meantime. Seeded so a test can start from "already
 * seen" without walking a tour to get there.
 */
export function createMemoryTourStore(seed: TourProgress[] = []): TourProgressStore & { rows: TourProgress[] } {
  const rows = [...seed]

  return {
    rows,
    load: () => rows,
    save: (progress) => {
      const index = rows.findIndex((row) => row.tourKey === progress.tourKey)
      if (index === -1) rows.push(progress)
      else rows[index] = progress
    },
  }
}
