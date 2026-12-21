import { Box, useStyleConfig, type StackProps } from '@chakra-ui/react'
import { forwardRef, type ReactNode } from 'react'

export type NavItemTone = 'rail' | 'canvas'

export interface NavItemProps extends Omit<StackProps, 'children'> {
  icon?: ReactNode
  label: ReactNode
  badge?: ReactNode
  isActive?: boolean
  tone?: NavItemTone
  /** Renders the row as an anchor. For an in-app route use `to`
   *  with `as={Link}` instead. */
  href?: string
  /** Router destination. Only has an effect with `as={Link}` or
   *  `as={NavLink}` — this component does not import a router, so on
   *  its own `to` lands on the element as a stray attribute and the
   *  row navigates nowhere. */
  to?: string
  /** Router state to carry with `to`, with `as={Link}`: the app's
   *  `backgroundLocation`, so the page it opens can come back. */
  state?: unknown
}

export const NavItem = forwardRef<HTMLDivElement, NavItemProps>(function NavItem(
  { icon, label, badge, isActive = false, tone = 'rail', href, ...rest },
  ref,
) {
  // The theme's `NavItem` config draws the row: classic's dark-rail
  // look, or forge's `.nv` with its ink bar.
  const styles = useStyleConfig('NavItem', {
    variant: tone,
    isActive,
    iconOnly: label == null,
  })
  return (
    <Box
      ref={ref}
      as={href ? 'a' : 'div'}
      {...(href ? { href } : {})}
      aria-current={isActive ? 'page' : undefined}
      __css={styles}
      {...rest}
    >
      {icon && (
        <Box className="chakra-nav-item__icon" flexShrink={0} display="grid" placeItems="center">
          {icon}
        </Box>
      )}
      {label != null && (
        <Box flex={1} textAlign="start">
          {label}
        </Box>
      )}
      {badge && <Box flexShrink={0}>{badge}</Box>}
    </Box>
  )
})
