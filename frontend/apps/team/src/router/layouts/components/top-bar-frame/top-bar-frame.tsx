import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { NotificationsDrawer, useNotificationsDrawer } from '@blacksmith/common/notifications'
import { WorkspaceTopBar } from '../workspace-top-bar'

interface TopBarFrameProps {
  /** Under the bar, over the page: a notice such as GitHub being disconnected. */
  banner?: ReactNode
  children: ReactNode
}

/** A page under the workspace's top bar, with no sidebar: the bar, any notice, the page, and the notifications the
 *  bar opens. */
export function TopBarFrame({ banner, children }: TopBarFrameProps) {
  const notifications = useNotificationsDrawer()
  return (
    <Flex direction="column" minH="screen" position="relative">
      <WorkspaceTopBar notifications={notifications} />
      {banner}
      <Flex as="main" flex={1} direction="column" minW={0}>
        {children}
      </Flex>
      <NotificationsDrawer isOpen={notifications.isOpen} onClose={notifications.close} />
    </Flex>
  )
}
