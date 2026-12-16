import { Flex } from '@chakra-ui/react'
import { Composer, Skeleton } from '@blacksmith/ui-kit'
import { EmptyConversation } from '@/features/studio/conversation/components/empty/empty-conversation'
import { useTaskDropConfirm } from '../hooks/use-task-drop-confirm'
import type { PanelTaskDrop } from '../hooks/use-panel-task-drop'
import { DroppedTicketCard } from './dropped-ticket-card'

interface Props {
  projectId: string
  drop: PanelTaskDrop
}

/** A ticket dropped on the chat, as the new Code chat it starts: whoever works it and what happens, and the composer
 *  with the ticket attached to the message, its owner changed right there. Sending starts the work; taking the ticket
 *  off backs out, before anything is changed. */
export function TaskDropConfirm({ projectId, drop }: Props) {
  const confirm = useTaskDropConfirm(drop)
  const { task } = confirm
  return (
    <Flex position="absolute" inset={0} zIndex={3} direction="column" bg="surface.canvas">
      <EmptyConversation
        intro={confirm.intro}
        starters={[]}
        teammate={confirm.teammate}
        composer={
          <Composer
            placeholder="Anything to add? Then send to start work…"
            onSend={confirm.start}
            isSending={confirm.isStarting}
            allowAttachments
            context={
              task ? (
                <DroppedTicketCard
                  task={task}
                  projectId={projectId}
                  currentUserId={confirm.currentUserId}
                  isStarting={confirm.isStarting}
                  onRemove={confirm.cancel}
                />
              ) : (
                <Skeleton h="64px" w="full" borderRadius="md" />
              )
            }
            hasContext={Boolean(task)}
            disabled={!task}
            sendLabel="Start work"
            autoFocus
          />
        }
      />
    </Flex>
  )
}
