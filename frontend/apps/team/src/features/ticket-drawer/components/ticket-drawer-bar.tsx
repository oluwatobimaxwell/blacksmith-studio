import { HStack } from '@chakra-ui/react'
import { Divider } from '@blacksmith/ui-kit'
import { TicketActions, type TaskView } from '@/features/task-detail'
import { InnerSidebarToggle } from '@/shared/components/studio-frame'

interface Props {
  view: TaskView
  isRailOpen: boolean
  onToggleRail: () => void
  onDeleted: () => void
}

/** The drawer's tools beside its close button: the ticket's menu, and showing or hiding its facts. */
export function TicketDrawerBar({ view, isRailOpen, onToggleRail, onDeleted }: Props) {
  if (!view.task) return null
  return (
    <HStack spacing="xs">
      <TicketActions view={view} onDeleted={onDeleted} />
      <InnerSidebarToggle
        isCollapsed={!isRailOpen}
        onToggle={onToggleRail}
        side="right"
        label={isRailOpen ? "Hide the ticket's details" : "Show the ticket's details"}
      />
      <Divider orientation="vertical" h="16px" borderColor="border.subtle" mx="xs" />
    </HStack>
  )
}
