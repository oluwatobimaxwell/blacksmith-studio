import { Box, Flex } from '@chakra-ui/react'
import { SplitScreen, useDisclosure } from '@blacksmith/ui-kit'
import { PlaceScope } from '@blacksmith/common/place'
import { StudioPanelTaskTargetContext } from '@/features/studio-panel'
import { InnerSidebarToggle } from '@/shared/components/studio-frame'
import type { TicketRef } from '../../composer/utils/ticket-ref'
import { useChatTaskTarget } from '../hooks/use-chat-task-target'
import { useStudioWork } from '../hooks/use-studio-work'
import { ChatTicketsPanel } from './chat-tickets-panel'
import { FlowTicketsPanel } from './flow-tickets-panel'
import { TicketDetail } from './ticket-detail'
import { TicketsPanel } from './tickets-panel'
import { WorkPageAt } from './work-page-at'
import { subjectId, type StudioSubject } from '../../screen/utils/studio-subject'

interface Props {
  projectId: string
  target: StudioSubject
  /** Puts a ticket in the composer, to hand to the chat with the next message; none where the chat takes none. */
  onPick: ((ticket: TicketRef) => void) | null
}

/** A chat's Tickets tab: the project's work as the app's own pages show it, managed from here (every sprint,
 *  the backlog, a sprint's board, dashboard and steps, or a Flow project's board), moved between in the tab, with the work sidebar in a panel
 *  beside it, as wide as it is dragged, or folded away; or the tickets this chat works. A ticket opens whole in the
 *  tab, to read and add to the chat, its own details in the panel's place; a card dragged off a board onto the
 *  composer is added to it too. */
export function TicketsView({ projectId, target, onPick }: Props) {
  const work = useStudioWork(projectId, target)
  const panel = useDisclosure({ defaultIsOpen: true })
  const dropTarget = useChatTaskTarget(subjectId(target), onPick)
  const isWorkShown = panel.isOpen && !work.ticket.taskId
  return (
    <PlaceScope place={work.place}>
      <StudioPanelTaskTargetContext.Provider value={dropTarget}>
        <SplitScreen
          isOpen={isWorkShown}
          right={
            work.isFlow ? (
              <FlowTicketsPanel
                board={work.board}
                inChat={work.chat.tickets.length}
                isChat={work.isChat}
                onShowChat={work.showChat}
                onFold={panel.onClose}
              />
            ) : (
              <TicketsPanel
                sidebar={work.sidebar}
                inChat={work.chat.tickets.length}
                isChat={work.isChat}
                onShowChat={work.showChat}
                onFold={panel.onClose}
              />
            )
          }
          rightWidth="280px"
          rightBg="surface.canvas"
          resizable
          minRightWidth={240}
          maxRightWidth="50%"
          minContentWidth={360}
          persistWidthKey="studio:tickets-panel-width"
        >
          <Flex position="relative" direction="column" flex={1} minH={0} overflowY="auto">
            {!panel.isOpen && !work.ticket.taskId && (
              <Box position="absolute" top="sm" right="sm" zIndex={1}>
                <InnerSidebarToggle
                  isCollapsed
                  onToggle={panel.onOpen}
                  side="right"
                  label={work.isFlow ? 'Show the work' : 'Show the sprints'}
                />
              </Box>
            )}
            {work.ticket.taskId ? (
              <TicketDetail taskId={work.ticket.taskId} onBack={work.ticket.close} onPick={onPick} />
            ) : work.isChat ? (
              <ChatTicketsPanel tickets={work.chat.tickets} onOpen={work.ticket.open} onBrowse={work.showWork} />
            ) : (
              <WorkPageAt page={work.page} />
            )}
          </Flex>
        </SplitScreen>
      </StudioPanelTaskTargetContext.Provider>
    </PlaceScope>
  )
}
