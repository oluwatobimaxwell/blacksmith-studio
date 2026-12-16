import type { ReactNode } from 'react'
import { Drawer, DrawerContent, DrawerOverlay } from '@blacksmith/ui-kit'
import { useCloseOnNavigate } from '../hooks/use-close-on-navigate'
import { INNER_SIDEBAR_WIDTH } from '../utils'

interface Props {
  isOpen: boolean
  onClose: () => void
  /** The open page's sidebar. */
  children: ReactNode
}

/** The open page's inner sidebar on a phone: a sheet in from the left over the page, gone once a place in it is opened. */
export function InnerSidebarSheet({ isOpen, onClose, children }: Props) {
  useCloseOnNavigate(onClose)
  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement="left">
      <DrawerOverlay bg="blackAlpha.500" />
      <DrawerContent
        bg="surface.canvas"
        maxW={`min(${INNER_SIDEBAR_WIDTH + 40}px, 86vw)`}
        pt="env(safe-area-inset-top)"
      >
        {children}
      </DrawerContent>
    </Drawer>
  )
}
