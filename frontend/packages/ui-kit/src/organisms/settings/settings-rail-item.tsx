import { NavLink, useLocation } from 'react-router-dom'
import { Flex } from '../../atoms/flex'
import { Text } from '../../atoms/text'
import { isValidElement, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

interface SettingsRailItemProps {
  label: string
  icon: LucideIcon | ReactNode
  danger?: boolean
  /** Inset, as a child of the row above. */
  indent?: boolean
  /** Link mode: renders a `NavLink`; active state is derived from the
   *  URL. Mutually exclusive with `onClick`. */
  href?: string
  /** Link mode only: active on the routes beneath `href` too. */
  matchNested?: boolean
  /** Action mode: renders a `<button>`; the caller owns active state
   *  via `isActive`. Mutually exclusive with `href`. */
  onClick?: () => void
  isActive?: boolean
}

export function SettingsRailItem({
  label,
  icon,
  danger,
  indent,
  href,
  matchNested,
  onClick,
  isActive,
}: SettingsRailItemProps) {
  const location = useLocation()

  if (href != null) {
    return (
      <NavLink to={href} end={!matchNested} replace state={location.state} aria-label={label}>
        {({ isActive: active }) => (
          <RailItemBody icon={icon} label={label} danger={danger} indent={indent} isActive={active} />
        )}
      </NavLink>
    )
  }

  return (
    <RailItemBody
      as="button"
      type="button"
      onClick={onClick}
      aria-label={label}
      w="full"
      icon={icon}
      label={label}
      danger={danger}
      indent={indent}
      isActive={!!isActive}
    />
  )
}

interface RailItemBodyProps {
  icon: LucideIcon | ReactNode
  label: string
  isActive: boolean
  danger?: boolean
  [prop: string]: unknown
}

/**
 * The styled row shared by both rail modes — icon + label with the
 * kit's active-accent treatment. Full-bleed: the highlight and the
 * left accent bar reach the rail's edges, with the label inset from
 * the left. Below `md` the row collapses to a centered icon (the label
 * is hidden but stays the accessible name via the item's `aria-label`).
 * Extra props (e.g. `as="button"`, `onClick`) spread onto the container.
 */
function RailItemBody({ icon, label, isActive, danger, indent, ...rest }: RailItemBodyProps) {
  const accentColor = danger ? 'danger' : 'brand'
  const restingColor = danger ? 'danger' : 'ink.muted'

  return (
    <Flex
      align="center"
      justify={{ base: 'center', md: 'flex-start' }}
      gap="sm"
      // Indented rows keep the full-bleed highlight and accent bar —
      // only the content moves, so a child row still reads as part of
      // the rail rather than as a floating list. `lg` rather than `xl`:
      // the offset has to be legible without spending the label width a
      // narrow rail does not have.
      pl={{ base: 0, md: indent ? 'lg' : 'md' }}
      pr={{ base: 0, md: 'md' }}
      py={{ base: 'sm', md: 'xs' }}
      cursor="pointer"
      position="relative"
      color={isActive ? (danger ? 'danger' : 'ink') : restingColor}
      bg={isActive ? 'surface.hover' : 'transparent'}
      boxShadow={isActive ? `inset 3px 0 0 var(--chakra-colors-${accentColor.replace('.', '-')})` : 'none'}
      transition="background 0.12s ease, color 0.12s ease"
      _hover={{
        bg: isActive ? 'surface.hover' : 'surface.subtle',
        color: danger ? 'danger' : 'ink',
      }}
      {...rest}
    >
      <RailMark icon={icon} />
      <Text
        as="span"
        fontSize="13px"
        // A child row resting one step lighter than its parent, so the
        // hierarchy survives when the marks are the only other cue.
        // Active still bolds — being where you are outranks being nested.
        fontWeight={isActive ? 600 : indent ? 400 : 500}
        noOfLines={1}
        display={{ base: 'none', md: 'inline' }}
      >
        {label}
      </Text>
    </Flex>
  )
}

/** A component reference — as opposed to an already-rendered element —
 *  is something this can size and stroke consistently, so every rail
 *  row's icon reads at the same weight regardless of which lucide icon
 *  a caller picked.
 *
 * `typeof icon === 'function'` alone used to gate this, which is true
 * for a plain function component but not for a `lucide-react` icon:
 * every icon in this package (0.400.x) is wrapped in `forwardRef`, so
 * at runtime it is an object carrying a `render` function, not a
 * function itself — and it is not a rendered element either, so
 * `isValidElement` also misses it. Both checks failing silently
 * dropped every bare icon this component was ever handed; nothing
 * threw, because "no icon" and "a caller forgot to render one" look
 * identical from here. */
function isComponentReference(icon: unknown): icon is LucideIcon {
  if (typeof icon === 'function') return true
  return (
    typeof icon === 'object' &&
    icon !== null &&
    '$$typeof' in icon &&
    typeof (icon as { render?: unknown }).render === 'function'
  )
}

function RailMark({ icon }: { icon: LucideIcon | ReactNode }) {
  if (isComponentReference(icon)) {
    const Icon = icon
    return <Icon size={14} strokeWidth={1.8} aria-hidden />
  }
  if (isValidElement(icon)) return <>{icon}</>
  return null
}
