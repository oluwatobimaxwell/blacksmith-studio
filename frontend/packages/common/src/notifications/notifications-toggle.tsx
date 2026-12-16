import { IconButton, Tooltip } from '@blacksmith/ui-kit'
import { ICON_SIZE_OF_LOOK, iconButtonLook, type IconButtonLook } from '../utils/icon-button-look'
import { BellIcon } from './bell-icon'

interface Props {
  count: number
  isOpen: boolean
  onToggle: () => void
  /** Small and square in a page's strip by default; round, the rail's size, in a studio's bar. */
  look?: IconButtonLook
}

/** The bell that opens the notifications panel, with the unread
 *  count on it and pressed while the panel is open. */
export function NotificationsToggle({ count, isOpen, onToggle, look = 'strip' }: Props) {
  return (
    <Tooltip label="Notifications" placement="bottom-end">
      <IconButton
        aria-label={count > 0 ? `Notifications, ${count} unread` : 'Notifications'}
        aria-pressed={isOpen}
        icon={<BellIcon count={count} size={ICON_SIZE_OF_LOOK[look]} />}
        {...iconButtonLook(look, isOpen)}
        onClick={onToggle}
      />
    </Tooltip>
  )
}
