import { useEffect, useRef } from 'react'
import { useFlowMovesLive } from '@blacksmith/common/live'
import { useFlowBoardLifecycle } from '@/api/hooks/flow'
import { flowMapActions } from '@/stores'
import { MOVE_SHOWN_MS, moveOf, workingOf } from '../utils'

/** Keeps the flow's store live while the flow is open: what is running from the project's channel, and each move made
 *  since it opened, drawn for as long as it travels down its edge. Emptied as the flow closes. */
export function useFlowMapLive(projectId: string, taskIds: ReadonlySet<string>) {
  const runs = useFlowBoardLifecycle(projectId, taskIds)
  const count = useRef(0)
  const timers = useRef(new Set<number>())

  useEffect(() => flowMapActions.showWorking(workingOf(runs)), [runs])

  useFlowMovesLive(projectId, (step) => {
    if (!taskIds.has(step.task_id)) return
    const move = moveOf(step, `move-${(count.current += 1)}`)
    flowMapActions.addMove(move)
    const timer = window.setTimeout(() => {
      timers.current.delete(timer)
      flowMapActions.dropMove(move.key)
    }, MOVE_SHOWN_MS)
    timers.current.add(timer)
  })

  useEffect(() => {
    const held = timers.current
    return () => {
      held.forEach((timer) => window.clearTimeout(timer))
      flowMapActions.clear()
    }
  }, [])
}
