import type { ReactNode } from 'react'
import { Flex } from '../../atoms/flex'
import { Toolbar } from '../../molecules/toolbar'

interface Props {
  header?: ReactNode
  /** Float the header over the panel's top, as `Toolbar.overlay` does. */
  headerOverlay?: boolean
  /** A fixed header height, to line up with a bar beside the panel. */
  headerHeight?: string
  onClose?: () => void
  children: ReactNode
}

/** A side panel's own frame: its header with the way to close it, and its body scrolling under it. */
export function PanelChrome({ header, headerOverlay = false, headerHeight, onClose, children }: Props) {
  return (
    // `relative` unconditionally — with no offsets it changes nothing, and it is what an overlaid header anchors to.
    <Flex direction="column" h="full" minW={0} position="relative">
      <Toolbar
        start={header}
        overlay={headerOverlay}
        onClose={onClose}
        closeLabel="Close panel"
        {...(headerHeight && !headerOverlay ? { minH: headerHeight, h: headerHeight, py: 0 } : {})}
      />
      <Flex flex={1} minH={0} direction="column" overflowY="auto">
        {children}
      </Flex>
    </Flex>
  )
}
