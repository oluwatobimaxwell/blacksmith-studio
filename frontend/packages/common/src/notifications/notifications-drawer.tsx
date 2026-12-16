import { DrawerPanel } from '@blacksmith/ui-kit'
import { NotificationsList } from './notifications-list'

interface Props {
  isOpen: boolean
  onClose: () => void
}

/** Every notification, from the right, on pages outside a project. */
export function NotificationsDrawer({ isOpen, onClose }: Props) {
  return (
    <DrawerPanel isOpen={isOpen} onClose={onClose} title="Notifications" size="sm">
      {isOpen && <NotificationsList />}
    </DrawerPanel>
  )
}
