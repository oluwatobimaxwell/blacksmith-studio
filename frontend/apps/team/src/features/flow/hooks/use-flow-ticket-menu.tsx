import { Ban, CircleCheck, Zap, ZapOff } from 'lucide-react'
import type { Task } from '@blacksmith/api'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import { useCurrentProject, useFailureToast } from '@blacksmith/common/hooks'
import { useFlowNotUrgent, useFlowUnblock, useFlowUrgent } from '@/api/hooks/flow'
import { isOpenTask, isTaskBlocked } from '@/shared/utils'
import { useFlowBlockPrompt } from './use-flow-block-prompt'

/** A Flow ticket's own menu items: block it with a reason or clear the block, for anyone on the project; mark it urgent
 *  or not, for somebody who plans the project's work. None off Flow, or for a closed ticket. */
export function useFlowTicketMenu(task: Task | undefined) {
  const { project } = useCurrentProject()
  const taskId = task?.id ?? ''
  const prompt = useFlowBlockPrompt(taskId)
  const unblock = useFlowUnblock(taskId)
  const urgent = useFlowUrgent(taskId)
  const notUrgent = useFlowNotUrgent(taskId)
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
