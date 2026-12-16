import { useState } from 'react'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useGrantedUpload } from '@blacksmith/common/queries/uploads'
import { allOf } from '@blacksmith/common/utils'
import type { ComposerSendPayload } from '@blacksmith/ui-kit'
import { useTaskToChat } from '@/api/hooks/project-sessions'
import { AGENT_SESSION_KIND } from '@/features/agent-worker'
import { useStudioGo } from '@/stores'
import { carriesTask, readTaskDrag, type TaskDragRef } from '../utils/task-drag'
import { usePanelDrop } from './use-panel-drop'

/** A ticket dropped on the panel, by anyone on the project: held for the person to confirm over the
 *  conversation, then worked in a new studio chat, which the studio opens on. */
export function usePanelTaskDrop(projectId: string, openPanel: () => void) {
  const failed = useFailureToast()
  const go = useStudioGo()
  const toChat = useTaskToChat(projectId, AGENT_SESSION_KIND)
  const upload = useGrantedUpload('task_message')
  const [isUploading, setUploading] = useState(false)
  const [droppedId, setDroppedId] = useState<string | null>(null)
  const [isHovered, setHovered] = useState(false)
  const hold = (taskId: string) => {
    setHovered(false)
    setDroppedId(taskId)
    openPanel()
  }
  const drop = usePanelDrop(carriesTask, (dataTransfer) => {
    const taskId = readTaskDrag(dataTransfer)
    if (taskId) hold(taskId)
    return Boolean(taskId)
  })

  return {
    ...drop,
    isOver: drop.isOver || isHovered,
    /** For a drag that is not the browser's own, such as a board's: held over the panel, and let go there. */
    target: { hover: setHovered, take: (task: TaskDragRef) => hold(task.id) },
    /** The ticket waiting to be confirmed, or null. */
    droppedId,
    isStarting: isUploading || toChat.isPending,
    cancel: () => setDroppedId(null),
    /** The ticket handed on with what the person wrote and the files they added, uploaded for the ticket first, as its
     *  own chat's are. */
    start: ({ text, attachments }: ComposerSendPayload) => {
      if (!droppedId) return
      const hand = (uploadIds: string[]) => {
        setUploading(false)
        toChat.hand(droppedId, text, uploadIds, {
          onSuccess: (session) => {
            setDroppedId(null)
            go(session.id)
          },
          onError: failed("Couldn't start work on the ticket"),
        })
      }
      setUploading(true)
      allOf<string>(
        attachments.map((file) => (callbacks) => upload(file, droppedId, callbacks)),
        {
          onSuccess: hand,
          onError: (error) => {
            setUploading(false)
            failed("Couldn't send the files")(error)
          },
        },
      )
    },
  }
}

export type PanelTaskDrop = ReturnType<typeof usePanelTaskDrop>
