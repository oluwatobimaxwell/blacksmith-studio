import type { ElementType, ReactElement } from 'react'
import { IconButton, Tooltip, type IconButtonProps } from '@blacksmith/ui-kit'

type Props = Omit<IconButtonProps, 'aria-label' | 'icon'> & {
  label: string
  icon: ReactElement
  isActive?: boolean
  /** Rendered as a link instead: a router `Link` with `to`, or an `a` with `href`. */
  as?: ElementType
  to?: string
  href?: string
  download?: string
  target?: string
  rel?: string
}

/** One of a doc's actions in the page's bar, named on hover, lit while what it opens is open. */
export function DocBarButton({ label, icon, isActive = false, ...button }: Props) {
  return (
    <Tooltip label={label} openDelay={300}>
      <IconButton
        aria-label={label}
        aria-pressed={isActive || undefined}
        icon={icon}
        variant={isActive ? 'subtle' : 'ghost'}
        size="sm"
        {...button}
      />
    </Tooltip>
  )
}
