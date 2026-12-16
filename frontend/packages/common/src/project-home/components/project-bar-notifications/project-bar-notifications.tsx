import { HostedPanel, Text } from '@blacksmith/ui-kit'
import { NotificationsToggle, useNotificationsUnreadCount } from '../../../notifications'
import { useHomeDetail } from '../../hooks/use-home-detail'
import { NotificationsPanel } from '../notifications-panel'

/** The project's notifications, from a frame's bar on every page of the project: the button, and the panel it opens in
 *  the frame's side panel. */
export function ProjectBarNotifications({ projectId }: { projectId: string }) {
  const detail = useHomeDetail(undefined)
  const { count } = useNotificationsUnreadCount({ projectId })
  return (
    <>
      <NotificationsToggle
        count={count}
        isOpen={detail.isNotificationsOpen}
        onToggle={detail.toggleNotifications}
        look="bar"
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
