import { Box } from '@chakra-ui/react'
import { NotificationsList } from '../../../notifications'

/** The project's notifications, all of them, in the home's side panel. */
export function NotificationsPanel({ projectId }: { projectId: string }) {
  return (
    <Box p="lg">
      <NotificationsList projectId={projectId} />
    </Box>
  )
}
