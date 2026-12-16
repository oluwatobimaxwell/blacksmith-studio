import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { FOLD_EASING, FOLD_MS, INNER_SIDEBAR_WIDTH } from '../utils/inner-sidebar-fold'
import type { InnerSidebarState } from './hooks/use-inner-sidebar-state'

const WIDTH = `${INNER_SIDEBAR_WIDTH}px`
const EASE = `${FOLD_MS}ms ${FOLD_EASING}`

interface Props {
  fold: InnerSidebarState
  /** The sidebar shown: the open page's, or another page's from its rail entry. */
  children: ReactNode
}

/** The frame's inner sidebar column, the whole height beside the rail: one panel that stays put while what is in it
 *  changes. Its column takes its new width at once, as only transforms move; folded away, the panel waits under the rail
 *  and slides out over the page on a peek, and back again. A page with nothing to show in it gets no column: the panel
 *  is taken out of the layout as when folded, or the grid would size the column to it. On a phone it is not drawn: the sidebar is a sheet there. */
export function InnerSidebarShell({ fold, children }: Props) {
  const isShown = fold.isFilled && (!fold.isCollapsed || fold.isPeeking)
  return (
    <Flex flexShrink={0} w={fold.isFilled && !fold.isCollapsed ? WIDTH : 0} h="full" minH={0} position="relative">
      <Flex
        direction="column"
        w={WIDTH}
        h="full"
        minH={0}
        position={fold.isCollapsed || !fold.isFilled ? 'absolute' : 'relative'}
        left={0}
        top={0}
        borderRightWidth="1px"
        borderColor="border.subtle"
        bg="surface.canvas"
        boxShadow={fold.isCollapsed && isShown ? 'xl' : 'none'}
        transform={isShown ? 'translateX(0)' : `translateX(-${WIDTH})`}
        visibility={isShown ? 'visible' : 'hidden'}
        transition={`transform ${EASE}, box-shadow ${EASE}, visibility ${EASE}`}
        onMouseEnter={fold.hold}
        onMouseLeave={fold.isPeeking ? fold.unpeek : undefined}
      >
        {children}
      </Flex>
    </Flex>
  )
}
