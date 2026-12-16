import type { ElementType, ReactNode } from 'react'
import { Box, Flex, HStack } from '@chakra-ui/react'
import { Avatar, type AvatarProps } from '../../atoms/avatar'
import { Text } from '../../atoms/text'
import { Tooltip } from '../../atoms/tooltip'
import { isForgeBased } from '../../theme/theme-name'

type AvatarSize = NonNullable<AvatarProps['size']>

export interface AvatarStackItem {
  /** Stable React key (e.g. user id, agent slug). */
  key: string
  /** Display name; drives the fallback initials when no `src`. */
  name?: string
  /** Avatar image URL. */
  src?: string
  /** Drawn in place of the avatar, framed by the same ring: a logo or
   *  another mark that is not a person's face. */
  mark?: ReactNode
  /** When set, the tile becomes a focusable Tooltip trigger.
   *  Accepts a string for simple labels or a `ReactNode` for rich,
   *  multi-line content (e.g. the team pulse's name + task + status
   *  tooltip body). */
  tooltip?: ReactNode
  /** Visually dim the tile; brightens on hover and focus. Useful for
   *  "idle vs active" presence treatments — the pulse strip uses it
   *  for teammates with no in-progress task. */
  dim?: boolean
  /** Makes the tile a link to this destination. Rendered through
   *  `linkAs` so the stack stays router-agnostic — the kit cannot
   *  import react-router. */
  href?: string
  /** Small node pinned to the tile's bottom-right, inside the avatar's
   *  frame — a presence pip, a count, a status glyph. */
  badge?: ReactNode
}

export interface AvatarStackProps {
  items: AvatarStackItem[]
  /** Visible avatars before the overflow chip. Defaults to 5. */
  max?: number
  /** Border colour framing each avatar. Match the surface the stack
   *  sits on (`surface.paper`, `surface.raised`, `transparent` for
   *  bare placements). Defaults to `surface.paper`, or the page
   *  background (`surface.canvas`) under forge, like the site. */
  borderColor?: string
  /** Trailing label rendered after the stack — e.g. "3 members" or
   *  "the EM and 2 others". */
  label?: ReactNode
  /** Avatar size; forwards to every tile. Defaults to `sm`. */
  size?: AvatarSize
  /** Inter-tile spacing. Negative for overlap, positive for
   *  separation. Defaults to `-8px` (tight overlap). */
  spacing?: string | number
  /** Component to render an `href` tile as — pass the router's `Link`.
   *  Without it, `href` tiles fall back to a plain anchor. */
  linkAs?: ElementType
  /** Makes the "+N" chip a link: where everyone the stack leaves out is
   *  listed. Rendered through `linkAs`, like a tile. */
  excessHref?: string
}

const DEFAULT_RING = isForgeBased ? 'surface.canvas' : 'surface.paper'

const FOCUS_RING = isForgeBased
  ? { opacity: 1, outline: '2px solid', outlineColor: 'focus', outlineOffset: '3px' }
  : { opacity: 1, outline: '2px solid', outlineColor: 'brand', outlineOffset: '2px' }

const SIZE_TO_PX: Partial<Record<string, string>> = {
  '2xs': '16px',
  xs: '24px',
  sm: '32px',
  md: '48px',
  lg: '64px',
  xl: '96px',
  '2xl': '128px',
}

/**
 * A row of overlapping avatars with optional per-tile tooltips and an
 * optional trailing label. Used for meeting attendees, channel
 * members, presence strips, and similar small "who's in here"
 * surfaces.
 *
 * Per-tile `tooltip` makes a tile a focusable Tooltip trigger; `dim`
 * fades the tile to 30% opacity (active/idle presence patterns).
 *
 * Renders nothing when `items` is empty — callers handle their own
 * empty states.
 */
export function AvatarStack({
  items,
  max = 5,
  borderColor = DEFAULT_RING,
  label,
  size = 'sm',
  spacing = '-8px',
  linkAs,
  excessHref,
}: AvatarStackProps) {
  if (items.length === 0) return null

  const visible = items.slice(0, max)
  const excess = items.length - visible.length

  const stack = (
    <Flex
      align="center"
      sx={{
        '& > *:not(:first-of-type)': { marginInlineStart: spacing },
      }}
    >
      {visible.map((item) => (
        <AvatarStackTile key={item.key} item={item} size={size} borderColor={borderColor} linkAs={linkAs} />
      ))}
      {excess > 0 && (
        <ExcessChip count={excess} size={size} borderColor={borderColor} href={excessHref} linkAs={linkAs} />
      )}
    </Flex>
  )

  if (!label) return stack

  return (
    <HStack spacing="sm" align="center">
      {stack}
      {typeof label === 'string' ? (
        <Text as="span" fontSize="12.5px" color="ink.muted">
          {label}
        </Text>
      ) : (
        label
      )}
    </HStack>
  )
}

interface TileProps {
  item: AvatarStackItem
  size: AvatarSize
  borderColor: string
  linkAs?: ElementType
}

function AvatarStackTile({ item, size, borderColor, linkAs }: TileProps) {
  const avatar = item.mark ? (
    <Box display="inline-flex" borderRadius="sm" outline="1.5px solid" outlineColor={borderColor}>
      {item.mark}
    </Box>
  ) : item.badge ? (
    <Box position="relative" display="inline-flex">
      <Avatar name={item.name} src={item.src} size={size} borderWidth="2px" borderColor={borderColor} />
      <Box position="absolute" bottom="0" right="0" lineHeight={0}>
        {item.badge}
      </Box>
    </Box>
  ) : (
    <Avatar name={item.name} src={item.src} size={size} borderWidth="2px" borderColor={borderColor} />
  )

  // An `href` tile is interactive on its own account, so it carries the
  // focus ring and hover lift even without a tooltip.
  const interactiveProps = item.href
    ? { as: linkAs ?? 'a', ...(linkAs ? { to: item.href } : { href: item.href }) }
    : { as: 'button' as const, type: 'button' as const }

  if (!item.tooltip && !item.dim && !item.href) {
    return avatar
  }

  if (item.tooltip) {
    const ariaLabel = typeof item.name === 'string' ? item.name : undefined
    return (
      <Tooltip label={item.tooltip} placement="top" hasArrow openDelay={120}>
        <Box
          {...(interactiveProps as object)}
          display="inline-flex"
          alignItems="center"
          justifyContent="center"
          borderRadius="full"
          bg="transparent"
          border="none"
          p={0}
          cursor="pointer"
          opacity={item.dim ? 0.3 : 1}
          transition="opacity 0.2s ease, transform 0.2s ease"
          _hover={{ opacity: 1, transform: 'translateY(-1px)' }}
          _focusVisible={FOCUS_RING}
          aria-label={ariaLabel}
        >
          {avatar}
        </Box>
      </Tooltip>
    )
  }

  if (item.href) {
    return (
      <Box
        {...(interactiveProps as object)}
        display="inline-flex"
        borderRadius="full"
        opacity={item.dim ? 0.3 : 1}
        transition="opacity 0.2s ease, transform 0.2s ease"
        _hover={{ opacity: 1, transform: 'translateY(-1px)' }}
        _focusVisible={FOCUS_RING}
      >
        {avatar}
      </Box>
    )
  }

  // `dim` only — passive wrapper, no interactive chrome.
  return (
    <Box display="inline-flex" opacity={0.3}>
      {avatar}
    </Box>
  )
}

interface ExcessChipProps {
  count: number
  size: AvatarSize
  borderColor: string
  href?: string
  linkAs?: ElementType
}

function ExcessChip({ count, size, borderColor, href, linkAs }: ExcessChipProps) {
  const link = href
    ? {
        as: linkAs ?? 'a',
        ...(linkAs ? { to: href } : { href }),
        'aria-label': `${count} more`,
        cursor: 'pointer',
        transition: 'transform 0.2s ease, color 0.2s ease',
        _hover: { transform: 'translateY(-1px)', color: 'ink' },
        _focusVisible: FOCUS_RING,
      }
    : {}
  return (
    <Flex
      {...(link as object)}
      align="center"
      justify="center"
      boxSize={SIZE_TO_PX[size as string] ?? '32px'}
      borderRadius="full"
      bg="surface.canvas"
      color="ink.muted"
      borderWidth="2px"
      borderColor={borderColor}
      fontSize="10px"
      fontWeight={600}
    >
      +{count}
    </Flex>
  )
}
