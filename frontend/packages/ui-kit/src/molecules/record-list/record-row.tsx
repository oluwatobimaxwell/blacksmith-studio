import type { DragEvent, ElementType, KeyboardEvent, ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Box, Flex, type FlexProps } from '@chakra-ui/react'
import { Text } from '../../atoms/text'
import { useLayerStyle } from '../../hooks/use-theme-style'
import { quietFocusRing } from '../../theme/utils/quiet-focus-ring'

export interface RecordRowProps {
  /** The one thing somebody scanning the list is scanning for. */
  title?: ReactNode
  /** Chips and badges that qualify the title — "Pending", "(you)". */
  titleAfter?: ReactNode
  /** The second line: a date, an email, a stamp. */
  subtitle?: ReactNode
  /** Leading slot — an avatar, an icon, a status dot. */
  start?: ReactNode
  /** Trailing slot — a value, a role badge, an action menu. */
  end?: ReactNode
  /** Content in place of the title/subtitle/end composition, for a
   *  row whose facts do not lie out in a line. The row still brings
   *  its own padding, hover, focus and separator. */
  children?: ReactNode
  /** Where the row goes. A real link, so it can be opened in a tab. */
  to?: string
  /** What `to` is drawn with, for an app whose links do more than the router's. */
  linkAs?: ElementType
  /** Router state to carry with `to` — the app's `backgroundLocation`
   *  convention, so a row that opens an overlay knows where closing
   *  it should land. */
  state?: unknown
  /** The same, off the router. */
  href?: string
  /** What the row opens, when it opens something in place. Without
   *  any of the three the row is a static line. */
  onClick?: () => void
  /** Set when `end` holds its own buttons. A button inside a button
   *  is invalid HTML, so the row becomes a div that answers to Enter
   *  and Space instead. */
  hasNestedControls?: boolean
  /** Interactive rows carry a chevron. Turn it off for a row whose
   *  trailing slot already says where it goes. */
  hideChevron?: boolean
  /** Hold the row back — archived, revoked, spent. */
  isDimmed?: boolean
  /** Tighter padding, for a one-line row in a picker. */
  isCompact?: boolean
  /** In a page's own list (`RecordList` with `isOnPage`): its words line up with the page's title, its hover reaching a
   *  little past them, and no chevron. */
  isOnPage?: boolean
  /** With `isOnPage`, a one-line row given room, as Claude lists its artifacts: taller, and a rounded hover in place of
   *  the list's hairlines (`RecordList` with `isFrameless`). */
  isRoomy?: boolean
  /** How many lines the title may take. One by default, because a
   *  title is usually a name; a row whose title is a sentence can
   *  ask for two. */
  titleLines?: number
  /** Makes the row draggable, carrying what this puts on the drag. */
  onDragStart?: (event: DragEvent) => void
  /** What a screen reader announces in place of the row's contents. */
  'aria-label'?: string
  /** For a row that folds something open below it: whether it is open, and the id of what it opens. */
  'aria-expanded'?: boolean
  'aria-controls'?: string
}

/** A page's row: the room past its words is taken back from the page's own padding. */
const PAGE_ROW: FlexProps = { w: 'calc(100% + 16px)', mx: '-8px', px: '8px', py: '10px', borderRadius: 'sm' }
const ROOMY_ROW: FlexProps = { w: 'calc(100% + 24px)', mx: '-12px', px: '12px', py: '14px', borderRadius: 'md' }

/**
 * One line in a `RecordList`.
 *
 * Two lines on the left, whatever qualifies them on the right, and a
 * chevron when there is something behind it. The row draws no border
 * of its own — the list joins them with hairlines so a run of them
 * reads as one object rather than a stack of cards.
 */
export function RecordRow({
  title,
  titleAfter,
  subtitle,
  start,
  end,
  children,
  to,
  linkAs = Link,
  state,
  href,
  onClick,
  hasNestedControls = false,
  hideChevron = false,
  isDimmed = false,
  isCompact = false,
  isOnPage = false,
  isRoomy = false,
  titleLines = 1,
  onDragStart,
  'aria-label': ariaLabel,
  'aria-expanded': ariaExpanded,
  'aria-controls': ariaControls,
}: RecordRowProps) {
  const isLink = Boolean(to || href)
  const isClickable = isLink || !!onClick
  const isButton = !isLink && !!onClick && !hasNestedControls
  const showChevron = isClickable && !hideChevron && !children && !isOnPage
  const rowStyle = useLayerStyle('recordRow')

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' && event.key !== ' ') return
    event.preventDefault()
    onClick?.()
  }

  const style: FlexProps = {
    w: 'full',
    textAlign: 'left',
    align: 'center',
    gap: 'md',
    px: isCompact ? 'md' : 'lg',
    py: isCompact ? 'sm' : 'md',
    ...(isOnPage && (isRoomy ? ROOMY_ROW : PAGE_ROW)),
    opacity: isDimmed ? 0.72 : 1,
    cursor: isClickable ? 'pointer' : undefined,
    textDecoration: 'none',
    transition: 'background-color 0.12s ease',
    _hover: isClickable ? { bg: 'surface.subtle', textDecoration: 'none' } : undefined,
    _focusVisible: quietFocusRing,
    sx: rowStyle,
    draggable: onDragStart ? true : undefined,
    onDragStart,
    'aria-label': ariaLabel,
    'aria-expanded': ariaExpanded,
    'aria-controls': ariaControls,
  }

  const body = children ?? (
    <>
      {start && <Box flexShrink={0}>{start}</Box>}

      <Flex direction="column" gap={0} minW={0} flex="1">
        <Flex align="center" gap="sm" wrap="wrap" minW={0}>
          <Text as="span" fontSize="14px" fontWeight="500" color="ink" noOfLines={titleLines}>
            {title}
          </Text>
          {titleAfter}
        </Flex>
        {subtitle && (
          <Text as="span" display="block" fontSize={isOnPage ? '13px' : '12px'} color="ink.muted">
            {subtitle}
          </Text>
        )}
      </Flex>

      {(end || showChevron) && (
        <Flex align="center" gap="sm" flexShrink={0}>
          {end}
          {showChevron && (
            <Box color="ink.faint" display="inline-flex">
              <ChevronRight size={15} aria-hidden />
            </Box>
          )}
        </Flex>
      )}
    </>
  )

  if (to) {
    return (
      <Flex as={linkAs} to={to} state={state} display="flex" {...style}>
        {body}
      </Flex>
    )
  }

  if (href) {
    return (
      <Flex as="a" href={href} {...style}>
        {body}
      </Flex>
    )
  }

  if (isButton) {
    return (
      <Flex as="button" type="button" onClick={onClick} {...style}>
        {body}
      </Flex>
    )
  }

  return (
    <Flex
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={isClickable ? onKeyDown : undefined}
      {...style}
    >
      {body}
    </Flex>
  )
}
