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
}

/** Down the studio's left: its head with the switch that shuts it, then tabs between the plain chats and the code's
 *  with a new chat at their end, a search, and the person's recent chats of that kind, more as the list is scrolled. */
export function StudioChatsSidebar({ projectId, panel, area, onArea, onOpened, onHide }: Props) {
  const areaSwitch = <ChatsAreaSwitch area={area} onChange={onArea} />
  return (
    <Flex direction="column" h="full" minH={0}>
      <ChatsSidebarHead onHide={onHide} />
      {area === 'code' ? (
        <CodeChats projectId={projectId} panel={panel} tabs={areaSwitch} onOpened={onOpened} />
      ) : (
        <PlainChats projectId={projectId} tabs={areaSwitch} onOpened={onOpened} />
      )}
    </Flex>
  )
}
