import { toursList, toursUpdate, type TourProgressWriteRequest } from '@blacksmith/api'
import type { TourProgress, TourProgressStore } from '@blacksmith/common/tour'

/**
 * Tour progress on the server, so it follows the person rather than
 * the browser.
 *
 * The one piece of this feature that knows there is an API. Swap it
 * for `createMemoryTourStore` in a test, or `createLocalTourStore` on
 * a surface with nowhere to keep it, and nothing else changes.
 *
 * Writes are fire-and-forget by design: the engine calls `save` on
 * every step, and a step must not wait on a round trip to draw. A
 * write that fails costs somebody a tour they have already seen,
 * which is cheaper than a tour that stutters.
 */
export function createApiTourStore(): TourProgressStore {
  return {
    load: async () => {
      const { data } = await toursList({ throwOnError: true })
      return (data ?? []).map((row): TourProgress => ({
        tourKey: row.tour_key,
        stepIndex: row.step_index,
        endedBy: row.finished_at ? 'finished' : row.skipped_at ? 'skipped' : undefined,
      }))
    },

    save: async (progress) => {
      const body: TourProgressWriteRequest = {
        step_index: progress.stepIndex,
        ending: progress.endedBy ?? '',
      }
      await toursUpdate({ path: { tour_key: progress.tourKey }, body })
    },
  }
}

/** One per bundle. The store holds no state of its own, so a second
 *  buys nothing and a fresh one per render would reload progress on
 *  every render of the shell. */
export const TOUR_STORE: TourProgressStore = createApiTourStore()
