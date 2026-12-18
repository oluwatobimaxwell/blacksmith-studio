import { type BoxProps } from '@chakra-ui/react'
import { forwardRef, type ElementType, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Surface } from '../../atoms/surface'

export interface ListRowProps extends Omit<BoxProps, 'title'> {
  /** Polymorphic root. Defaults to react-router-dom's `Link` so a
   *  bare `<ListRow to="...">` becomes a navigating row out of the
   *  box. Pass `as="button"` for toggle rows, `as="div"` for
   *  presentational ones. */
  as?: ElementType
  /** React-router navigation target. Forwarded to the underlying
   *  element (typically `Link`). */
  to?: string
  /** React-router location state, carried with `to`, such as the page to return to. */
  state?: unknown
  /** Plain anchor href for non-router rows. */
  href?: string
  /** Button type, for `as="button"` rows. Worth stating: a button
   *  with no type defaults to `submit`, so a toggle row inside a form
   *  posts it. */
  type?: 'button' | 'submit' | 'reset'
  /** Visual accent. Active rows get an `accent.subtle` border instead
   *  of the default subtle one — used for "this is the one in flight"
   *  states (e.g. the active sprint). */
  isActive?: boolean
  /** Dim historical / read / archived rows back so they read as
   *  context rather than the primary action. */
  isDimmed?: boolean
  /** When the row isn't a link / button, hover affordances are
   *  suppressed automatically. Set this to opt back in for
   *  presentational rows that still want the lift. */
  isInteractive?: boolean
  children: ReactNode
}

/**
 * The single card used by every list page — sprints, channels,
 * meetings, docs, anywhere else we line up records as clickable rows.
 *
 *   Shape: the kit's `Surface` card, `lg` radius, `md` padding.
 *   Hover: accent-subtle border, faint elevation (translate + sm
 *   shadow), `surface.raised` background. Suppressed on dimmed or
 *   non-interactive rows.
 *   Active: accent-subtle border at rest (mirrors the hover border).
 *
 * Polymorphic via `as` — pass `Link` and a `to` prop for navigating
 * rows; the component forwards both through.
 */
export const ListRow = forwardRef<HTMLDivElement, ListRowProps>(function ListRow(
  { as = Link, isActive = false, isDimmed = false, isInteractive, children, ...rest },
  ref,
) {
  // A row is interactive when it has navigation / click behaviour.
  // Default = true for Link-shaped rows (`to` or `href` set), false
  // for plain `div`s, and overridable via the explicit prop.
  const isNavigating = Boolean(rest.onClick) || 'to' in rest || 'href' in rest
  const interactive = isInteractive ?? isNavigating
  const showHover = interactive && !isDimmed

  return (
    <Surface
      as={as}
      ref={ref}
      display="block"
      borderColor={isActive ? 'accent.subtle' : undefined}
      borderRadius="lg"
      p="md"
      overflow="visible"
      opacity={isDimmed ? 0.78 : 1}
      textDecoration="none"
      cursor={showHover ? 'pointer' : undefined}
      transition="border-color 0.15s ease, background-color 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease"
      _hover={
        showHover
          ? {
              borderColor: 'accent.subtle',
              bg: 'surface.raised',
              transform: 'translateY(-1px)',
              boxShadow: 'sm',
              textDecoration: 'none',
            }
          : undefined
      }
      _focusVisible={
        showHover
          ? {
              outline: 'none',
              borderColor: 'brand',
              boxShadow: 'ring',
            }
          : undefined
      }
      {...rest}
    >
      {children}
    </Surface>
  )
})
