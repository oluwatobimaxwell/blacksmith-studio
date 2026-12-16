'use client'

import { Drawer, DrawerBody, DrawerCloseButton, DrawerContent, DrawerOverlay } from '@ui-kit/atoms'
import { StartActions } from '@/components/shared'
import { SidebarNav } from './sidebar-nav'

interface Props {
  isOpen: boolean
  onClose: () => void
}

/** On a phone, the sidebar and the ways on, in a drawer from the left. */
export function MobileMenu({ isOpen, onClose }: Props) {
  return (
    <Drawer isOpen={isOpen} onClose={onClose} placement="left" size="xs">
      <DrawerOverlay />
      <DrawerContent bg="surface.canvas" id="site-menu">
        <DrawerCloseButton />
        <DrawerBody pt="xxl" pb="xl" px="md">
          <StartActions direction="column" align="stretch" onNavigate={onClose} mb="xl" />
          <SidebarNav onNavigate={onClose} />
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  )
}
