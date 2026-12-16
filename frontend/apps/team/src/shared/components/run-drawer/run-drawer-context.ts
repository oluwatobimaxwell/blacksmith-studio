import { createContext, useContext } from 'react'
import type { Agent } from '@blacksmith/api'
import type { RunSet } from './run-set'
import type { WorkSet } from './work-set'

export interface RunDrawerValue {
  /** The project's runs, so a surface can ask whether the thing it is
   *  rendering is one of them before offering the way in. */
  runs: RunSet
  /** The runs and the reviews together, for the strip. */
  work: WorkSet
  /** The project's team, for putting a face on a run's slug. The
   *  reviewer is among them. */
  teammates: Agent[]
  isLoading: boolean
  open: () => void
}

export const RunDrawerContext = createContext<RunDrawerValue | null>(null)

/**
 * Null outside a project — this is a project-scoped surface, and
 * callers treat null as "nobody to point at" rather than throwing.
 */
export function useRunDrawer(): RunDrawerValue | null {
  return useContext(RunDrawerContext)
}
