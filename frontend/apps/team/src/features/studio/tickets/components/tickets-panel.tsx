import { ListChecks } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { SprintsSidebarBody, type SprintsSidebarModel } from '@/pages/sprints'
import { NewSprintButton } from '@/shared/components/new-sprint-button'
import {
  InnerSidebarItem,
  InnerSidebarPanel,
  InnerSidebarToggle,
  SUB_BAR_HEIGHT,
} from '@/shared/components/studio-frame'

interface Props {
  sidebar: SprintsSidebarModel
  /** How many tickets this chat works, and whether they are what shows. */
  inChat: number
  isChat: boolean
  /** Shows the tickets this chat works; none for a chat that works none, which has no such row. */
  onShowChat: (() => void) | null
  /** Folds the panel away, leaving the page open. */
  onFold: () => void
}

/** Beside the work in the Tickets tab, as the app's work sidebar: the tickets this chat works, the backlog and every
 *  sprint in one group at the top, then each sprint by where it stands, each opening beside it, and a way to plan a new
 *  sprint. */
export function TicketsPanel({ sidebar, inChat, isChat, onShowChat, onFold }: Props) {
  return (
    <InnerSidebarPanel
      headHeight={SUB_BAR_HEIGHT}
      title="Work"
      action={
        <HStack spacing="2px">
          <NewSprintButton />
          <InnerSidebarToggle isCollapsed={false} onToggle={onFold} side="right" label="Hide the sprints" />
        </HStack>
      }
    >
      <SprintsSidebarBody
        {...sidebar}
        lead={
          onShowChat && (
            <InnerSidebarItem
              to={onShowChat}
              label="This chat"
              icon={<ListChecks size={14} aria-hidden />}
              end={
                <Text as="span" fontSize="11px" color="ink.faint">
                  {inChat}
                </Text>
              }
              isActive={isChat}
            />
          )
        }
      />
    </InnerSidebarPanel>
  )
}
