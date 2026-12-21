import { forwardRef } from 'react'
import { PageFilterButton } from '@blacksmith/common/filter-menu'
import { LiveDot, type ButtonProps, type SwitcherItem } from '@blacksmith/ui-kit'
import type { EnvironmentFace } from '../utils'

interface Props extends ButtonProps {
  environment: SwitcherItem
  face: EnvironmentFace
}

/** Opens the environment switcher from a page's head, as a filter: the open one's dot and name. The switcher's popover
 *  passes the rest. */
export const EnvironmentFilterTrigger = forwardRef<HTMLButtonElement, Props>(function EnvironmentFilterTrigger(
  { environment, face, ...rest },
  ref,
) {
  return (
    <PageFilterButton
      ref={ref}
      title={face.label}
      leftIcon={face.dot ? <LiveDot intent={face.dot} size="sm" pulse={face.dot === 'working'} /> : undefined}
      {...rest}
    >
      {environment.label}
    </PageFilterButton>
  )
})
