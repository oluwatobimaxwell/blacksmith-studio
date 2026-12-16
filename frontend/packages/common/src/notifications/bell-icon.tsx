import { Box } from '@chakra-ui/react'
import { NotificationBadge } from '@blacksmith/ui-kit'
import { Bell } from 'lucide-react'

/** Past nine the exact figure stops helping; the inbox has it. */
const BADGE_MAX = 9

/** The bell with its unread count on the top-right corner of the round
 *  button that opens notifications. The badge's left edge is pinned
 *  just inside the bell's empty top-right corner, so the bell stays in
 *  view and a wider "9+" grows away from it. */
export function BellIcon({ count, size = 18 }: { count: number; size?: number }) {
  return (
    <Box position="relative" display="inline-flex">
      <Bell size={size} aria-hidden />
      {count > 0 && (
        <Box position="absolute" top="-8px" left="calc(100% - 8px)">
          <NotificationBadge label={`${count} unread`} count={count} max={BADGE_MAX} size="sm" withHalo />
        </Box>
      )}
    </Box>
  )
}
