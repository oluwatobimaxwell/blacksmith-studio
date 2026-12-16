import { Maximize2, Minimize2 } from 'lucide-react'
import { IconButton } from '../icon-button'
import { Tooltip } from '../tooltip'

export interface WidthToggleProps {
  isWide: boolean
  onToggle: () => void
}

/** Widens what it sits on to the whole screen, and back. */
export function WidthToggle({ isWide, onToggle }: WidthToggleProps) {
  const label = isWide ? 'Back to normal width' : 'Use the full screen width'
  return (
    <Tooltip label={label} placement="top">
      <IconButton
        aria-label={label}
        aria-pressed={isWide}
        icon={isWide ? <Minimize2 size={15} aria-hidden /> : <Maximize2 size={15} aria-hidden />}
        variant="ghost"
        size="sm"
        flexShrink={0}
        onClick={onToggle}
      />
    </Tooltip>
  )
}
