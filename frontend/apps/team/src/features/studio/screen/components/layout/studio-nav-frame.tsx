import type { ReactNode } from 'react'
import { Flex, SplitScreen } from '@blacksmith/ui-kit'
import { switchingLook } from '../../utils/switching-look'

/** How narrow and how wide the chats can be dragged: a chat's title still reads, and the studio keeps the room. */
const NAV_MIN_WIDTH = 232
const NAV_MAX_WIDTH = 420

interface Props {
  /** Down the left, the whole height: the chats. On a phone they cover the studio. */
  nav: ReactNode
  isNavOpen: boolean
  isPhone: boolean
  /** Another chat is being drawn in its place: the one shown dims and waits. */
  isSwitching: boolean
  /** The studio on the chat shown, which starts afresh for each chat while the chats stay put. */
  children: ReactNode
}

/** A studio with its chats down the left, sliding open and shut and dragged wider or narrower by their edge, and the
 *  chat shown beside them, dimmed while another is drawn in its place. */
export function StudioNavFrame({ nav, isNavOpen, isPhone, isSwitching, children }: Props) {
  return (
    <SplitScreen
      h="100dvh"
      flex="none"
      bg="surface.canvas"
      placement="left"
      isOpen={isNavOpen}
      right={
        <Flex
          as="aside"
          aria-label="Chats"
          aria-hidden={!isNavOpen}
          inert={!isNavOpen}
          direction="column"
          h="full"
          minH={0}
        >
          {nav}
        </Flex>
      }
      rightWidth={{ base: '100vw', md: '280px' }}
      rightBg="surface.subtle"
      minRightWidth={NAV_MIN_WIDTH}
      maxRightWidth={NAV_MAX_WIDTH}
      persistWidthKey="studio:sidebar-width"
    >
      <Flex flex={1} minW={0} minH={0} display={isPhone && isNavOpen ? 'none' : 'flex'} {...switchingLook(isSwitching)}>
        {children}
      </Flex>
    </SplitScreen>
  )
}
