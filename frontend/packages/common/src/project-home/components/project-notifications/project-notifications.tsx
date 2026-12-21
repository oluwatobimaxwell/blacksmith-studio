import { Bell } from 'lucide-react'
import { HostedPanel, NavItem, Text } from '@blacksmith/ui-kit'
import { NavCount } from '../../../nav-count'
import { useNotificationsUnreadCount } from '../../../notifications'
import { useHomeDetail } from '../../hooks/use-home-detail'
import { NotificationsPanel } from '../notifications-panel'

/** The project's notifications, as a row among the sidebar's pages with how many are unread, opening in the frame's
 *  side panel. */
export function ProjectNotifications({ projectId }: { projectId: string }) {
  const detail = useHomeDetail(undefined)
  const { count } = useNotificationsUnreadCount({ projectId })
  return (
    <>
      <NavItem
        as="button"
        w="full"
        tone="canvas"
        icon={<Bell size={16} />}
        label="Notifications"
        aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
        aria-pressed={detail.isNotificationsOpen}
        isActive={detail.isNotificationsOpen}
        onClick={detail.toggleNotifications}
        badge={count > 0 && <NavCount count={count} />}
      />
      <HostedPanel
        isOpen={detail.isNotificationsOpen}
        header={
          <Text fontSize="13px" fontWeight={600}>
            Notifications
          </Text>
        }
        onClose={detail.closeNotifications}
        persistWidthKey="project:info-panel-width"
      >
        <NotificationsPanel projectId={projectId} />
      </HostedPanel>
    </>
  )
}
