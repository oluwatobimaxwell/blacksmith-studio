import { create } from 'zustand'
import type { FlowMapMove, FlowMapWorking } from './flow-map-types'

export interface FlowMapState {
  working: FlowMapWorking
  /** The moves being drawn travelling down their routes. */
  moves: FlowMapMove[]
}

export const NOTHING_WORKING: FlowMapWorking = { tickets: new Set(), stages: new Set(), routes: new Set() }

/** The open flow's live state: what is running and what is moving. Each stage, ticket and edge reads only its own
 *  part, so a run starting redraws the stage it runs in, not the whole flow. Only one flow is open at a time; it is
 *  emptied as the flow closes. Read through the `use…` hooks, changed through `flowMapActions`. */
export const useFlowMapStore = create<FlowMapState>(() => ({ working: NOTHING_WORKING, moves: [] }))
