import { NOTHING_WORKING, useFlowMapStore } from './flow-map-store'
import type { FlowMapMove, FlowMapWorking } from './flow-map-types'
import { sameMembers } from './same-members'

/** Each part kept as it was when its members did not change, so whatever reads it is not redrawn. */
const keepUnchanged = (held: FlowMapWorking, next: FlowMapWorking): FlowMapWorking => ({
  tickets: sameMembers(held.tickets, next.tickets) ? held.tickets : next.tickets,
  stages: sameMembers(held.stages, next.stages) ? held.stages : next.stages,
  routes: sameMembers(held.routes, next.routes) ? held.routes : next.routes,
})

export const flowMapActions = {
  showWorking: (next: FlowMapWorking) =>
    useFlowMapStore.setState(({ working }) => {
      const kept = keepUnchanged(working, next)
      const isSame =
        kept.tickets === working.tickets && kept.stages === working.stages && kept.routes === working.routes
      return isSame ? {} : { working: kept }
    }),
  addMove: (move: FlowMapMove) => useFlowMapStore.setState(({ moves }) => ({ moves: [...moves, move] })),
  dropMove: (key: string) =>
    useFlowMapStore.setState(({ moves }) => ({ moves: moves.filter((move) => move.key !== key) })),
  clear: () => useFlowMapStore.setState({ working: NOTHING_WORKING, moves: [] }),
}
