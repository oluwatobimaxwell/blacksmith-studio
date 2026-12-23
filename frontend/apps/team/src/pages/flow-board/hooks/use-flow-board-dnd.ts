import { useCallback, useMemo, useState } from 'react'
import {
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from '@dnd-kit/core'
import { sortableKeyboardCoordinates } from '@dnd-kit/sortable'
import type { Task, TaskStatusEnum } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useTransitionTask } from '@/api/hooks/tasks'
import { useTaskToChat } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { useStudioGo } from '@/stores'
import { flowDrop } from '../utils'
import { useFlowApprove } from './use-flow-approve'

/** Dragging a card to another column of a Flow board (`flowDrop`). From Specs into Build it is pulled: handed to a new
 *  chat, which starts its work and opens. Into Done it is approved: its open pull request merges, or it closes with a
 *  note when it has none. Anywhere else its status changes.
 *  The server says no to a full stage or a ticket not ready, and the card stays where it was; the board moves as the
 *  server sends it. Mount `doneDialog` beside the board. */
export function useFlowBoardDnd(projectId: string, tasks: readonly Task[]) {
  const [activeId, setActiveId] = useState<string | null>(null)
  const transition = useTransitionTask()
  const approval = useFlowApprove()
  const toChat = useTaskToChat(projectId, AGENT_SESSION_KIND)
  const go = useStudioGo()
  const failed = useFailureToast()
  const sensors = useSensors(
    // So a click that opens the card does not start a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )
  const byId = useMemo(() => new Map(tasks.map((task) => [task.id, task])), [tasks])

  const onDragStart = useCallback((event: DragStartEvent) => setActiveId(String(event.active.id)), [])
  const onDragCancel = useCallback(() => setActiveId(null), [])
  const onDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      setActiveId(null)
      const task = byId.get(String(active.id))
      const to = (over?.data.current?.sortable?.containerId ?? over?.id) as TaskStatusEnum | undefined
      const drop = task && to ? flowDrop(task, to) : null
      if (!task || !to || !drop) return
      if (drop === 'pull') {
        toChat.hand(task.id, '', [], {
          onSuccess: (session) => go(session.id),
          onError: failed(`Couldn't pull ${task.code} into Build`),
        })
      } else if (drop === 'approve') {
        approval.approve(task)
      } else {
        transition.mutate({ taskId: task.id, status: to }, { onError: failed(`Couldn't move ${task.code}`) })
      }
    },
    [byId, toChat, go, failed, transition, approval],
  )

  return {
    sensors,
    activeTask: activeId ? (byId.get(activeId) ?? null) : null,
    onDragStart,
    onDragEnd,
    onDragCancel,
    doneDialog: approval.dialog,
  }
}
