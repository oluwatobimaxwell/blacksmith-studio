import type { TaskStatusEnum } from '@blacksmith/api'
import { useShallow } from 'zustand/react/shallow'
import { useFlowMapStore } from './flow-map-store'

/** Whether one of a stage's actions is running. */
export const useStageWorking = (stage: TaskStatusEnum) => useFlowMapStore((state) => state.working.stages.has(stage))

/** Whether one of a ticket's actions is running. */
export const useTicketWorking = (taskId: string) => useFlowMapStore((state) => state.working.tickets.has(taskId))

/** The routes an action is running for. */
export const useWorkingRoutes = () => useFlowMapStore((state) => state.working.routes)

/** The moves travelling down one route. */
export const useRouteMoves = (route: string) =>
  useFlowMapStore(useShallow((state) => state.moves.filter((move) => move.route === route)))

/** The routes any ticket is travelling down, each once. */
export const useMovingRoutes = () =>
  useFlowMapStore(useShallow((state) => [...new Set(state.moves.map((move) => move.route))]))
