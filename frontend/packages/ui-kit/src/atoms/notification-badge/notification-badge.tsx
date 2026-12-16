import { Box, useStyleConfig, type BoxProps } from '@chakra-ui/react'

export type NotificationBadgeTone = 'primary' | 'neutral'
export type NotificationBadgeSize = 'sm' | 'md' | 'lg'

const COUNT_CAP = 99

export interface NotificationBadgeProps extends Omit<BoxProps, 'as' | 'children'> {
  /** Visual prominence. `primary` for "you have unread / pending"
   *  attention; `neutral` for ambient counts. */
  tone?: NotificationBadgeTone
  /** `sm` for inline rail rows; `md` for icon overlays; `lg` for
   *  avatar overlays / louder spots. */
  size?: NotificationBadgeSize
  /** When set, the badge renders as a count pill ("3", "12", "99+").
   *  Omit (or pass `0`) to render the bare dot variant. */
  count?: number
  /** Pill content that is not a count — "#3", "NEW", "BETA". Wins over
   *  `count` when both are set. Keep it to about three characters: the
   *  pill is sized for a small number, and a word in it stops reading
   *  as a badge and starts reading as a button. */
  text?: string
  /** Optional override of the "99+" rollover. Defaults to 99 — counts
   *  above this render as `${max}+`. */
  max?: number
  /** Halo ring used when the badge is anchored over an icon or
   *  avatar so it stays legible against arbitrary backgrounds.
   *  Defaults to off (inline use). The ring picks up `haloColor` —
   *  by default the active `surface.canvas` token so it flips with
   *  color mode. */
  withHalo?: boolean
  /** Override the halo ring color. Accepts any chakra color token
   *  (semantic or palette). Use when the badge sits on a surface
   *  that differs from `surface.canvas` (e.g. a paper card). */
  haloColor?: string
  /** ARIA label — required since the badge carries the only signal.
   *  Examples: "Unread messages", "Unread DM from Naledi", "3 unread". */
  label: string
}

/**
 * The cross-app "you have something" badge. Two modes, one component:
 *
 *   `<NotificationBadge label="Unread messages" />`            → dot
 *   `<NotificationBadge label="3 unread" count={3} />`         → count pill
 *   `<NotificationBadge label="3rd place" text="#3" />`        → text pill
 *
 * Use `withHalo` whenever the badge is overlaid on an icon or avatar
 * (collapsed nav, avatar corners) so the ring keeps it legible. For
 * pulsing "live now" cues use `<LiveDot>` instead — that's a different
 * vocabulary.
 */
export function NotificationBadge({
  tone = 'primary',
  size = 'sm',
  count,
  text,
  max = COUNT_CAP,
  withHalo = false,
  haloColor = 'surface.canvas',
  label,
  ...rest
}: NotificationBadgeProps) {
  const halo = withHalo ? `0 0 0 2px var(--chakra-colors-${haloColor.replace(/\./g, '-')})` : undefined

  // One question — is there anything to print — asked once. Splitting
  // it across the dot branch and the pill's content is how a badge
  // ends up rendering an empty pill for `count: 0`.
  const display = text ?? (count ? capped(count, max) : null)

  // The theme's `NotificationBadge` config draws the dot or the pill.
  const styles = useStyleConfig('NotificationBadge', {
    variant: tone,
    size,
    isDot: display === null,
  })

  return (
    <Box as="span" role="status" aria-label={label} __css={styles} boxShadow={halo} {...rest}>
      {display}
    </Box>
  )
}

function capped(count: number, max: number): string {
  return count > max ? `${max}+` : String(count)
}
