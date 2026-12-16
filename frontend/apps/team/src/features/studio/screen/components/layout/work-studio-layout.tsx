import type { DragEventHandler, ReactNode } from 'react'
import { Flex, SplitScreen } from '@blacksmith/ui-kit'
import { isPaneShown, type StudioSide } from '../../utils/studio-side'
import { SlideColumn } from './slide-column'

/** The narrowest the chat goes beside the tabs: its composer and a message still fit. */
const CHAT_MIN_WIDTH = 360

interface Props {
  /** Across the top: the way back, what the studio is about, Go live, and the switches for what is beside the chat. */
  header: ReactNode
  /** The conversation, the studio's centre. */
  chat: ReactNode
  /** What is shown beside the chat. */
  side: StudioSide
  /** Where the work stands, in a narrow column. */
  details: ReactNode
  /** The tabs, in a wide column the whole height, dragged wider or narrower. */
  pane: ReactNode
  /** On a phone what is beside the chat covers it, rather than squeezing it. */
  isPhone: boolean
  onDragStart?: DragEventHandler
  /** Dialogs and the like, outside the frame. */
  children?: ReactNode
}

/** A studio on a chat: the chat in the middle under the bar, and beside it, on the right, the details under the bar too, or the tabs the whole height, their strip level with the bar, or nothing, when the chat has the
 *  width to itself. Each slides open and shut. */
export function WorkStudioLayout({ header, chat, side, details, pane, isPhone, onDragStart, children }: Props) {
  const detailsCoverChat = isPhone && side === 'details'
  return (
    <Flex flex={1} minW={0} minH={0} onDragStart={onDragStart}>
      <SplitScreen
        flex={1}
        minW={0}
        minH={0}
        isOpen={isPaneShown(side)}
        isFull={side === 'full'}
        right={pane}
        rightWidth={{ base: '100%', md: '560px', xl: '760px' }}
        rightBg="surface.canvas"
        persistWidthKey="studio:pane-width"
        maxRightWidth="100%"
        minContentWidth={CHAT_MIN_WIDTH}
      >
        <Flex direction="column" h="full" minW={0} minH={0}>
          {header}
          <Flex flex={1} minH={0}>
            <Flex
              as="section"
              aria-label="Chat"
              direction="column"
              flex={1}
              minW={0}
              minH={0}
              display={detailsCoverChat ? 'none' : 'flex'}
            >
              {chat}
            </Flex>
            <SlideColumn
              label="Details"
              isOpen={side === 'details'}
              width={{ base: '100vw', md: '380px' }}
              edge="right"
            >
              {details}
            </SlideColumn>
          </Flex>
        </Flex>
      </SplitScreen>
      {children}
    </Flex>
  )
}
