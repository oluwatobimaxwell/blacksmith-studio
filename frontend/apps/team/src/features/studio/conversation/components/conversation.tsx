import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { LoadOlderButton } from '@blacksmith/ui-kit'
import { useScrollToLatest } from '@/shared/components/activity-log'
import { ENTRY_LOOK } from '../utils/entry-look'
import { latestSignature } from '../utils/latest-signature'
import { sentSignature } from '../utils/sent-signature'
import { continuesTurn } from '../utils/continues-turn'
import { useKeepPlaceAbove } from '../hooks/use-keep-place-above'
import { PAGE_WIDTH } from '../../screen/utils/page-width'
import { type RunWaiting } from '../utils/run-waiting'
import { type StudioCast } from '../../run/utils/run-clock/studio-cast'
import { type TimelineItem } from '../utils/timeline-types'
import type { PanelSelection } from '../../side-panel/hooks/use-side-panel'
import { TimelineEntry, type Outbox } from './timeline-entry'

/** A chat's history loaded a page at a time: whether there is more, and loading it. */
export interface OlderMessages {
  hasOlder: boolean
  isFetching: boolean
  onLoad: () => void
}

interface Props {
  items: readonly TimelineItem[]
  cast: StudioCast
  currentUserId: number | null
  prUrl: string | null
  /** Why the turn asked for has not started, or null. */
  waiting?: RunWaiting | null
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
  /** Sending a message that did not go again, or letting it go. */
  outbox: Outbox
  /** Before the first turn, where the chat came from, such as the plain chat it was started from. */
  header?: ReactNode
  /** After the last turn, what is going on beside the chat, such as a review of its pull request. */
  footer?: ReactNode
  /** Earlier messages to load above the first, for a chat that loads its history a page at a time. */
  older?: OlderMessages
}

/** The chat between the developer and the teammate, newest at the bottom. */
export function Conversation({
  items,
  cast,
  currentUserId,
  prUrl,
  waiting = null,
  selectedId,
  onSelect,
  outbox,
  header,
  footer,
  older,
}: Props) {
  const scroller = useScrollToLatest(latestSignature(items), sentSignature(items))
  useKeepPlaceAbove(scroller, items[0]?.id)

  return (
    // A block scroller: as a flex row it stretched the column to its own height,
    // and the entries shrank to fit instead of scrolling.
    <Box ref={scroller} flex={1} minH={0} overflowY="auto" px="lg">
      <Flex direction="column" gap="lg" w="full" maxW={PAGE_WIDTH} mx="auto" py="lg">
        {older?.hasOlder && <LoadOlderButton isFetching={older.isFetching} onClick={older.onLoad} />}
        {header}
        {items.map((item, index) => (
          // Marked so the reader's place can be kept by it when earlier messages land above.
          <Flex key={item.id} data-entry-id={item.id} {...ENTRY_LOOK}>
            <TimelineEntry
              item={item}
              isContinued={continuesTurn(items, index)}
              cast={cast}
              currentUserId={currentUserId}
              prUrl={prUrl}
              waiting={waiting}
              selectedId={selectedId}
              onSelect={onSelect}
              outbox={outbox}
            />
          </Flex>
        ))}
        {footer}
      </Flex>
    </Box>
  )
}
