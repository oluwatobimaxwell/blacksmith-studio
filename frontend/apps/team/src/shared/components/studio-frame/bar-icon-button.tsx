import type { ReactElement } from 'react'
import { forwardRef } from '@chakra-ui/react'
import { IconButton } from '@blacksmith/ui-kit'
import { BarTooltip } from './bar-tooltip'

interface Props {
  /** Said to screen readers and shown on hover. */
  label: string
  icon: ReactElement
  /** A switch that is on: lit, and pressed for screen readers. */
  isActive?: boolean
  onClick?: () => void
}

/** A round icon on a studio's bar, named on hover. Its ref reaches the button, so it can open a popover. */
export const BarIconButton = forwardRef<Props, 'button'>(function BarIconButton(
  { label, icon, isActive, onClick, ...rest },
  ref,
) {
  return (
    <BarTooltip label={label}>
      <IconButton
        ref={ref}
        aria-label={label}
        aria-pressed={isActive}
        icon={icon}
        variant="ghost"
        size="sm"
        color={isActive ? 'ink' : 'ink.muted'}
        onClick={onClick}
        {...rest}
      />
    </BarTooltip>
  )
})
