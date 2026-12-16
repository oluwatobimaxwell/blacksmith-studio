import { PanelLeftClose, PanelLeftOpen, PanelRightClose, PanelRightOpen } from 'lucide-react'
import { IconButton, Tooltip } from '@blacksmith/ui-kit'

interface Props {
  isCollapsed: boolean
  onToggle: () => void
  /** The side the sidebar is on: its icon points the way it folds. */
  side?: 'left' | 'right'
  /** What it does, in place of folding the sidebar or keeping it open. */
  label?: string
}

const ICONS = {
  left: { open: PanelLeftOpen, close: PanelLeftClose },
  right: { open: PanelRightOpen, close: PanelRightClose },
}

/** Folds the sidebar away, or, while it only peeks out or is folded, brings it back. */
export function InnerSidebarToggle({ isCollapsed, onToggle, side = 'left', label }: Props) {
  const said = label ?? (isCollapsed ? 'Keep the sidebar open' : 'Close the sidebar')
  const Icon = isCollapsed ? ICONS[side].open : ICONS[side].close
  return (
    <Tooltip label={said} openDelay={300}>
      <IconButton
        aria-label={said}
        size="xs"
        variant="ghost"
        color="ink.faint"
        _hover={{ color: 'ink' }}
        icon={<Icon size={15} aria-hidden />}
        onClick={onToggle}
      />
    </Tooltip>
  )
}
