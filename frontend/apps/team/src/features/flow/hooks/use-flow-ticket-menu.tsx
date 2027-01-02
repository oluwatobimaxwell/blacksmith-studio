import { Ban, CircleCheck, TimerOff, Zap, ZapOff } from 'lucide-react'
import type { Task } from '@blacksmith/api'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import { useCurrentProject, useFailureToast } from '@blacksmith/common/hooks'
import { useCurrentUserId } from '@blacksmith/common/org'
import { useFlowNotUrgent, useFlowStopWaiting, useFlowUnblock, useFlowUrgent } from '@/api/hooks/flow'
import { TASK_STATUS_META } from '@blacksmith/common/utils'
import { isOpenTask, isTaskBlocked } from '@/shared/utils'
import { canStopWaiting } from '../utils/can-stop-waiting'
import { useFlowBlockPrompt } from './use-flow-block-prompt'
import { useWaitsForRoom } from './use-waits-for-room'

/** A Flow ticket's own menu items: block it with a reason or clear the block, for anyone on the project; mark it urgent
 *  or not, for somebody who plans the project's work; stop it waiting in a stage's queue, for whoever asked the move or
 *  plans the project's work. None off Flow, or for a closed ticket. */
export function useFlowTicketMenu(task: Task | undefined) {
  const { project } = useCurrentProject()
  const taskId = task?.id ?? ''
  const prompt = useFlowBlockPrompt(taskId)
  const unblock = useFlowUnblock(taskId)
  const urgent = useFlowUrgent(taskId)
  const notUrgent = useFlowNotUrgent(taskId)
  const stopWaiting = useFlowStopWaiting(taskId)
  const { queued } = useWaitsForRoom(taskId)
  const userId = useCurrentUserId()
  const failed = useFailureToast()
  const path = { path: { task_id: taskId } }

  if (!task || !project?.is_flow || !isOpenTask(task)) return { items: [], prompt }
  const items: ActionMenuItem[] = [
    isTaskBlocked(task)
      ? {
          icon: <CircleCheck size={14} aria-hidden />,
          label: 'Clear the block',
          onClick: () => unblock.mutate(path, { onError: failed("Couldn't clear the block") }),
        }
      : { icon: <Ban size={14} aria-hidden />, label: 'Mark as blocked…', onClick: prompt.open },
    ...(queued && canStopWaiting(queued, userId, !!project.can_manage_sprints)
      ? [
          {
            icon: <TimerOff size={14} aria-hidden />,
            label: `Stop waiting for ${TASK_STATUS_META[queued.stage].label}`,
            onClick: () => stopWaiting.mutate(path, { onError: failed("Couldn't stop it waiting") }),
          },
        ]
      : []),
    ...(project.can_manage_sprints
      ? [
          task.expedite
            ? {
                icon: <ZapOff size={14} aria-hidden />,
                label: 'No longer urgent',
                onClick: () => notUrgent.mutate(path, { onError: failed("Couldn't change the ticket") }),
              }
            : {
                icon: <Zap size={14} aria-hidden />,
                label: 'Mark as urgent',
                onClick: () => urgent.mutate(path, { onError: failed("Couldn't mark the ticket urgent") }),
              },
        ]
      : []),
  ]
  return { items, prompt }
}
