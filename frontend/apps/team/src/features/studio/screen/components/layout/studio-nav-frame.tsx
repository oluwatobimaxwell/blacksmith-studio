import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { switchingLook } from '../../utils/switching-look'
import { SlideColumn } from './slide-column'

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

/** A studio with its chats down the left, sliding open and shut, and the chat shown beside them, dimmed while another
 *  is drawn in its place. */
export function StudioNavFrame({ nav, isNavOpen, isPhone, isSwitching, children }: Props) {
  return (
    <Flex h="100dvh" minH={0} bg="surface.canvas">
      <SlideColumn
        label="Chats"
        isOpen={isNavOpen}
        width={{ base: '100vw', md: '280px' }}
        edge="left"
        bg="surface.subtle"
      >
        {nav}
      </SlideColumn>
      <Flex flex={1} minW={0} minH={0} display={isPhone && isNavOpen ? 'none' : 'flex'} {...switchingLook(isSwitching)}>
        {children}
      </Flex>
    </Flex>
  )
}
