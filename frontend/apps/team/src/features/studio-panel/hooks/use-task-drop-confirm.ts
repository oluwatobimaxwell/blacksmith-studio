import { useMe } from '@blacksmith/common/hooks'
import { useTaskDetail } from '@/api/hooks/tasks'
import { ticketDropIntro } from '@/features/studio/conversation/utils/chat-intro'
import { THE_AGENT } from '@/shared/utils/the-agent'
import type { PanelTaskDrop } from './use-panel-task-drop'

/** What confirming a dropped ticket shows: the ticket, the new Code chat it starts and who works it, and who is
 *  confirming, for its owner. */
export function useTaskDropConfirm(drop: PanelTaskDrop) {
  const { data: task } = useTaskDetail({ taskId: drop.droppedId ?? undefined })
  const { data: me } = useMe()
  return {
    task: task ?? null,
    intro: ticketDropIntro(task?.assignee_agent_slug ? THE_AGENT.name : null),
    /** Who works it, as the new chat's face. */
    teammate: THE_AGENT,
    /** Who is confirming, for the ticket's owner picker. */
    currentUserId: me?.id ?? null,
    start: drop.start,
    cancel: drop.cancel,
    isStarting: drop.isStarting,
  }
}
