import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { PAGE_WIDTH } from '../../screen/utils/page-width'
import type { StudioCast } from '../../run/utils/run-clock/studio-cast'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import type { RunWaiting } from '../utils/run-waiting'
import type { TimelineItem } from '../utils/timeline-types'
import { ChatLoading } from './chat-loading'
import { Conversation, type OlderMessages } from './conversation'
import { ResendContext } from './resend-context'
import type { Outbox } from './timeline-entry'

interface Props {
  items: readonly TimelineItem[]
  cast: StudioCast
  currentUserId: number | null
  prUrl: string | null
  waiting: RunWaiting | null
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
  outbox: Outbox
  /** Sends a message of the person's again; null when they cannot send now. */
  onResend: ((body: string) => void) | null
  /** The composer, at the chat's foot once it has started. */
  composer: ReactNode
  /** Over the composer at the chat's foot: banners and markers about the next message. */
  aboveComposer?: ReactNode
  /** What the chat shows before anything is said, the composer in it. */
  empty: ReactNode
  /** Its messages are still on their way: the thread's shape shows, not its welcome. */
  isLoading?: boolean
  /** Before the first turn, where the chat came from. */
  header?: ReactNode
  /** After the last turn, what is going on beside the chat. */
  footer?: ReactNode
  /** Earlier messages to load above the first, for a chat that loads its history a page at a time. */
  older?: OlderMessages
}

/** A chat with the agent as every kind of chat draws it: the empty state until something is said, then the turns and
 *  messages, newest at the bottom, with the composer at their foot. */
export function ChatSurface({ items, composer, aboveComposer, empty, isLoading = false, onResend, ...thread }: Props) {
  if (items.length === 0) return isLoading ? <ChatLoading /> : <>{empty}</>
  return (
    <ResendContext.Provider value={onResend}>
      <Conversation items={items} {...thread} />
      <Flex justify="center" px="lg" pb="sm" flexShrink={0}>
        <Flex direction="column" gap="xs" w="full" maxW={PAGE_WIDTH}>
          {aboveComposer}
          {composer}
        </Flex>
      </Flex>
    </ResendContext.Provider>
  )
}
