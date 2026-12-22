import { ListTodo } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { TaskDetailContent, TicketActions, useTaskDetailsRail, useTaskView } from '@/features/task-detail'
import { InnerSidebarToggle } from '@/shared/components/studio-frame'
import { BackBar } from '../../components/back-bar'
import { ticketRefOf, type TicketRef } from '../../composer/utils/ticket-ref'

interface Props {
  taskId: string
  onBack: () => void
  /** Puts the ticket in the composer, to hand to the chat with the next message. */
  /** Adds it to the chat; none where the chat takes no tickets. */
  onPick: ((ticket: TicketRef) => void) | null
}

/** One ticket whole in the Tickets tab, as its own page shows it, under a slim bar back to where it was opened from. Its next step puts
 *  it in this chat rather than opening its own studio. */
export function TicketDetail({ taskId, onBack, onPick }: Props) {
  const view = useTaskView(taskId)
  const { task } = view
  const rail = useTaskDetailsRail()
  return (
    <Flex direction="column" flex={1} minH={0}>
      <BackBar
        onBack={onBack}
        backLabel="Back"
        icon={<ListTodo size={14} aria-hidden />}
        trailing={
          task && (
            <HStack spacing="xs">
              <TicketActions view={view} onDeleted={onBack} />
              <InnerSidebarToggle
                isCollapsed={!rail.isOpen}
                onToggle={rail.toggle}
                side="right"
                label={rail.isOpen ? "Hide the ticket's details" : "Show the ticket's details"}
              />
            </HStack>
          )
        }
      >
        <Text as="span" fontSize="13px" fontWeight={600} color="ink">
          Ticket
        </Text>
        {task && (
          <Text as="span" fontFamily="mono" fontSize="11.5px" color="ink.faint">
            {task.code}
          </Text>
        )}
      </BackBar>
      <Flex direction="column" flex={1} minH={0} overflowY="auto">
        <TaskDetailContent
          view={view}
          isRailOpen={rail.isOpen}
          chat={task && onPick ? { label: 'Add to chat', add: () => onPick(ticketRefOf(task)) } : undefined}
        />
      </Flex>
    </Flex>
  )
}
