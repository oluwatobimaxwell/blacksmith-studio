import { Flex, VisuallyHidden } from '@chakra-ui/react'
import { keyframes } from '@emotion/react'
import { X } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { IconButton } from '../../atoms/icon-button'
import { Text } from '../../atoms/text'
import { BANNER_VARIANTS, type BannerVariant } from './banner-variants'
import { useStackedBanner } from './use-stacked-banner'

export type BannerSurface = 'card' | 'strip'

/** The icon's reserved box on a card, and the `md` gap that follows
 *  it. Named rather than inlined because the stacked action has to
 *  land where the text begins, and a second copy of these numbers
 *  would drift the moment either changed. */
const ICON_BOX = 32
/** The dismiss button growing in from nothing, taking the action with it:
 *  its width and the gap before it, 24px and 4px. */
const revealDismiss = keyframes`
  from { margin-inline-start: -28px; opacity: 0; }
  to { margin-inline-start: 0; opacity: 1; }
`
const GAP = 16

/** How long the spoken copy stays in the live region. Long enough for
 *  a screen reader to take it, short enough that it does not then sit
 *  in the accessibility tree as a second copy of words already on
 *  screen — someone browsing the page afterwards should meet the
 *  banner once. */
const ANNOUNCE_HOLD_MS = 1000

export interface BannerProps {
  /** Title line, rendered as semibold body. */
  title: ReactNode
  /** Secondary line below the title. Optional. */
  description?: ReactNode
  /** Already-rendered icon, sized appropriately (~18px for `card`,
   *  ~16px for `strip`). Optional — a banner without an icon still
   *  composes cleanly. */
  icon?: ReactNode
  /** Right-side action — typically a `Button`. Optional. */
  action?: ReactNode
  /** Semantic color family. Drives background, border, and icon
   *  tint. Default `'neutral'` (surface-subtle, no semantic load).
   *  Reach for `'warning' | 'danger' | 'success' | 'accent'` when
   *  the banner is communicating a status, not just chrome. */
  variant?: BannerVariant
  /** Form factor:
   *
   *   - `'card'` (default) — rounded, fully-bordered card. For
   *     inline notices inside a content area.
   *   - `'strip'` — flush full-width strip with a single bottom
   *     border + tighter padding. For top-of-app notices that span
   *     the page, like "reconnect your X" prompts wired into the
   *     `AppShell.topBar` slot.
   */
  surface?: BannerSurface
  /** A `card`'s padding: `'md'` (default), or `'sm'` for a narrow column such as a side panel, with a smaller
   *  icon box. */
  size?: 'sm' | 'md'
  /**
   * Renders a `×` that calls this. For a banner that nags — a prompt,
   * a reminder, an invitation — where somebody who has read it and
   * decided should be able to put it away.
   *
   * Deliberately opt-in rather than automatic. A banner that exists to
   * explain why something is broken (a spent budget, an exhausted
   * balance) is the answer to a question the reader is about to ask,
   * and letting them hide it means the next hour is spent wondering
   * why the agents went quiet.
   */
  onDismiss?: () => void
  /** What the dismiss button announces. Defaults to "Dismiss". */
  dismissLabel?: string
  /**
   * Reads the banner out when it appears mid-page, rather than
   * leaving it for whoever happens to tab past.
   *
   * Opt-in: a banner that is on screen from the first paint is part
   * of the page and gets read in order, and announcing it again the
   * moment the reader arrives is noise.
   *
   * Note for tests: while the announcement is being spoken the title
   * and description are briefly in the document twice — once visible,
   * once inside the live region — so reach for `getAllByText` or
   * scope the query to the banner itself.
   */
  announce?: boolean
}

export type { BannerVariant }

/**
 * Inline notice with optional icon + action button. The shared shell
 * for sprint banners (pre-kickoff, meeting card, start prompt, etc.)
 * AND for app-wide top-of-page notices — `surface="strip"` swaps the
 * card chrome for a flush full-width bar.
 *
 * A `card` stacks on a narrow screen: the action drops below the text
 * rather than holding its width beside it. It used to stay in one row
 * at every width — `wrap` was set, but the text column carries
 * `flex={1} minW={0}` and so gave up its own width instead of pushing
 * anything on to a second line. On a phone that left a full-width
 * button beside a column of about three words, with the title broken
 * across three lines and the description breaking on nearly every
 * word.
 *
 * A `strip` does not stack. It is a compact top-of-app bar whose text
 * is already clamped to one line, and a bar that grows to three rows
 * on a phone is chrome eating the page it is announcing something
 * about.
 *
 * Inside a `BannerStack` it draws nothing itself: it hands what it would
 * show to the stack, which shows it alone or folds it into one summary.
 */
export function Banner({
  icon,
  title,
  description,
  action,
  variant = 'neutral',
  surface = 'card',
  size = 'md',
  onDismiss,
  dismissLabel = 'Dismiss',
  announce = false,
}: BannerProps) {
  const isStacked = useStackedBanner({
    icon,
    title,
    description,
    action,
    variant,
    surface,
    onDismiss,
    dismissLabel,
    announce,
  })
  const v = BANNER_VARIANTS[variant]
  const isStrip = surface === 'strip'
  // A title with nothing under it is one line: the icon, the words and
  // the action share its centre rather than the top of a taller card.
  const isOneLine = isStrip || !description
  const isCompact = size === 'sm'
  const iconBox = isOneLine || isCompact ? 20 : ICON_BOX
  const isSpeaking = _useAnnouncement(announce)
  if (isStacked) return null
  // Where the text starts, past the icon box and the `md` gap beside
  // it — so a stacked action lines up under the words it follows
  // rather than under the avatar.
  const textInset = `${iconBox + GAP}px`
  // The icon belongs to the text, not to the row: when the action
  // drops below, these two stay together on the line above.
  const lede = (
    <Flex align={isOneLine ? 'center' : 'flex-start'} gap="md" flex={1} minW={0}>
      {icon && (
        <Flex
          color={v.iconColor}
          align="center"
          justify="center"
          minW={`${iconBox}px`}
          minH={`${iconBox}px`}
          flexShrink={0}
        >
          {icon}
        </Flex>
      )}
      <Flex direction="column" gap={isStrip || isCompact ? '0' : 'xs'} flex={1} minW={0}>
        <Text fontSize={isStrip ? '13px' : '13.5px'} color="ink" fontWeight={600} noOfLines={isStrip ? 1 : undefined}>
          {title}
        </Text>
        {description && (
          <Text
            fontSize={isStrip ? '12px' : '13px'}
            color="ink.muted"
            lineHeight="1.55"
            noOfLines={isStrip ? 1 : undefined}
          >
            {description}
          </Text>
        )}
      </Flex>
    </Flex>
  )

  return (
    <Flex
      as="section"
      data-banner
      direction={isStrip ? 'row' : { base: 'column', sm: 'row' }}
      // Stretched while stacked so the text fills the card rather than
      // shrinking to fit its own longest line.
      align={isStrip ? 'center' : { base: 'stretch', sm: isOneLine ? 'center' : 'flex-start' }}
      gap="md"
      bg={v.bg}
      borderTop={isStrip ? undefined : '1px solid'}
      borderRight={isStrip ? undefined : '1px solid'}
      borderLeft={isStrip ? undefined : '1px solid'}
      borderBottom="1px solid"
      borderColor={v.border}
      borderRadius={isStrip ? '0' : 'lg'}
      px={isStrip ? { base: 'lg', md: 'xl' } : isOneLine || isCompact ? 'md' : 'lg'}
      py={isStrip || isOneLine || isCompact ? 'sm' : 'lg'}
      wrap="wrap"
    >
      {/* Deliberately a copy rather than the visible text wearing a
          role: the words have to arrive *after* the region does, and
          holding the visible ones back would paint an empty banner
          for a frame. See `_useAnnouncement`. */}
      {announce && (
        <VisuallyHidden role="status">
          {isSpeaking && (
            <>
              {title}
              {description ? <> {description}</> : null}
            </>
          )}
        </VisuallyHidden>
      )}
      {lede}
      {(action || onDismiss) && (
        // Indented to clear the icon once stacked, so the action lines
        // up with the words it follows rather than with the avatar.
        <Flex align="center" gap="xs" flexShrink={0} pl={isStrip ? undefined : { base: textInset, sm: '0' }}>
          {action}
          {onDismiss && (
            <IconButton
              size="xs"
              variant="ghost"
              aria-label={dismissLabel}
              icon={<X size={14} strokeWidth={2.2} />}
              onClick={onDismiss}
              color="ink.muted"
              _hover={{ color: 'ink' }}
              // Hidden until the banner is pointed at or tabbed into, so the
              // action sits flush against the edge; it grows in when shown,
              // which slides the action across rather than jumping it. On
              // touch there is no hover, so it stays in view.
              sx={{
                '@media (hover: hover)': {
                  display: 'none',
                  '[data-banner]:hover &, [data-banner]:focus-within &': {
                    display: 'inline-flex',
                    animation: `${revealDismiss} 0.2s ease`,
                  },
                },
              }}
            />
          )}
        </Flex>
      )}
    </Flex>
  )
}

/**
 * Whether the live region is currently carrying the message.
 *
 * A live region announces what *changes* inside it, so one that
 * enters the document with its text already in place announces
 * nothing — some readers speak it anyway, others take it for page
 * content that was always there and stay silent. That coin flip is
 * the thing `announce` exists to settle, so the region is mounted
 * empty and the words are put in afterwards, where they read as a
 * change to a region the reader is already watching. Then they are
 * taken out again, so the page is not left holding two copies of the
 * same sentence.
 *
 * Keyed on the flag alone rather than on the words: `title` and
 * `description` are `ReactNode`, so an inline element would be a new
 * value every render and the effect would never come to rest.
 */
function _useAnnouncement(announce: boolean): boolean {
  const [isSpeaking, setSpeaking] = useState(false)

  useEffect(() => {
    if (!announce) {
      setSpeaking(false)
      return
    }
    const speak = window.setTimeout(() => setSpeaking(true), 0)
    const hush = window.setTimeout(() => setSpeaking(false), ANNOUNCE_HOLD_MS)
    return () => {
      window.clearTimeout(speak)
      window.clearTimeout(hush)
    }
  }, [announce])

  return isSpeaking
}
