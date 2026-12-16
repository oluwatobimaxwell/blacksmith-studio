import type { LucideIcon } from 'lucide-react'
import { IconButton } from '../../atoms/icon-button'
import { Tooltip } from '../../atoms/tooltip'
import { dockIcon } from './dock-icon'

interface Props {
  icon: LucideIcon
  label: string
  /** What its tooltip says, its label with its shortcut. */
  tooltip: string
  isPressed: boolean
  onClick: () => void
}

/** A floating-bar button that stays pressed while what it chooses holds: a tool, picking or commenting. */
export function ActionDockToggle({ icon, label, tooltip, isPressed, onClick }: Props) {
  return (
    <Tooltip label={tooltip} openDelay={200}>
      <IconButton
        aria-label={label}
        aria-pressed={isPressed}
        icon={dockIcon(icon)}
        size="sm"
        variant={isPressed ? 'soft' : 'ghost'}
        onClick={onClick}
      />
    </Tooltip>
  )
}
