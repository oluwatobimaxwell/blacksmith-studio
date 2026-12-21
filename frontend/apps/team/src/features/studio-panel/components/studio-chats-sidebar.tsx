import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import type { StudioPanelState } from '../hooks/use-studio-panel'
import type { ChatsArea } from '../utils/chats-area'
import { ChatsAreaSwitch } from './chats-area-switch'
import { ChatsSidebarHead } from './chats-sidebar-head'
import { CodeChats } from './code-chats'
import { PlainChats } from './plain-chats'

interface Props {
  projectId: string
  panel: StudioPanelState
  /** Whether it lists the plain chats or the code's. */
  area: ChatsArea
  onArea: (area: ChatsArea) => void
  /** After a chat is opened or started from the sidebar. */
  onOpened: () => void
  /** Shuts the sidebar, from the switch in its head. */
  onHide: () => void
  /** Under its head, when there are any. */
  notices: ReactNode
  /** The project's pages, under New chat. */
  pages: ReactNode
  /** At its foot: the person and their account. */
  foot: ReactNode
}

/** Down the project's left: its head with the switch that shuts it, the project's notices, then the switch between the plain chats and the
 *  code's, a new chat, the project's pages, a search, and the person's recent chats of that kind, more as the list is
 *  scrolled; the person's account at its foot. */
export function StudioChatsSidebar({ projectId, panel, area, onArea, onOpened, onHide, notices, pages, foot }: Props) {
  const areaSwitch = <ChatsAreaSwitch area={area} onChange={onArea} />
  return (
    <Flex direction="column" h="full" minH={0}>
      <ChatsSidebarHead onHide={onHide} />
      {notices}
      {area === 'code' ? (
        <CodeChats projectId={projectId} panel={panel} tabs={areaSwitch} pages={pages} onOpened={onOpened} />
      ) : (
        <PlainChats projectId={projectId} tabs={areaSwitch} pages={pages} onOpened={onOpened} />
      )}
      <Box px="sm" py="xs" flexShrink={0}>
        {foot}
      </Box>
    </Flex>
  )
}
