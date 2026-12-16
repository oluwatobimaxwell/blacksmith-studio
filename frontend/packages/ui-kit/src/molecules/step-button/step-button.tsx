import { forwardRef, type ReactElement } from 'react'
import { IconButton, type IconButtonProps } from '../../atoms/icon-button'

export interface StepButtonProps extends Omit<IconButtonProps, 'aria-label' | 'icon'> {
  /** What this steps to, for screen readers and the tooltip. */
  label: string
  icon: ReactElement
  /** Route to step to, when rendered as a router link (`as={Link}`).
   *  Declared here because `IconButtonProps` knows about `as` but not
   *  about what the element it becomes will want. */
  to?: string
}

/**
 * The round arrow that steps to the next thing in a sequence.
 *
 * One definition for every "previous / next" pair: the board's lane
 * scroller, the ticket's walk through its sprint, and anything else
 * that pages through an ordered set. They were drifting apart — the
 * board's were ghost circles with a hairline, the ticket's were filled
 * `subtle` squares — which made two controls that do the same kind of
 * thing look like two different kinds of control.
 *
 * Quiet until pointed at, and quieter still when there is nowhere to
 * go: a disabled step reads as the end of the run rather than as a
 * broken button.
 *
 * Takes the rest of `IconButton`'s props, so it can be rendered as a
 * router link (`as={Link} to={…}`) where stepping is a navigation
 * rather than a scroll.
 */
export const StepButton = forwardRef<HTMLButtonElement, StepButtonProps>(function StepButton(
  { label, icon, ...rest },
  ref,
) {
  return (
    <IconButton
      ref={ref}
      aria-label={label}
      icon={icon}
      size="sm"
      variant="ghost"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="full"
      color="ink.muted"
      _hover={{ bg: 'surface.subtle', color: 'ink' }}
      _disabled={{ opacity: 0.35, cursor: 'default' }}
      {...rest}
    />
  )
})
