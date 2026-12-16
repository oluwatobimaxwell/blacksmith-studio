import type { DragEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import { InnerSidebarItemTip } from './inner-sidebar-item-tip'

interface Props {
  /** Its page, or what opens it in place; none for a row that only says what it was. */
  to?: string | (() => void)
  label: string
  /** A short code before the name, such as a sprint's number. */
  code?: string
  /** What it says beside its name, such as when it runs: shown on hover, so the row stays one line. */
  meta?: string
  /** A small glyph before the name, for a sidebar of sections rather than records. */
  icon?: ReactNode
  /** At the end of its row, such as a mark that it is unread. */
  end?: ReactNode
  isActive: boolean
  /** Makes the row draggable, carrying what this puts on the drag. */
  onDragStart?: (event: DragEvent) => void
}

/** A row in an inner sidebar that opens its page beside it, or opens it in place, on the rail's faint wash of the ink while that page is
 *  open. Always one line; what it says beside its name opens beside the row on hover. */
export function InnerSidebarItem({ to, label, code, meta, icon, end, isActive, onDragStart }: Props) {
  const look = {
    'aria-current': isActive ? ('page' as const) : undefined,
    'aria-description': meta,
    onDragStart,
    draggable: onDragStart ? true : undefined,
    align: 'center',
    gap: 'sm',
    minW: 0,
    px: 'sm',
    py: '6px',
    borderRadius: 'md',
    color: isActive ? 'ink' : 'ink.muted',
    bg: isActive ? 'color-mix(in srgb, var(--chakra-colors-ink) 10%, transparent)' : 'transparent',
    _hover: isActive ? undefined : { bg: 'surface.subtle', color: 'ink' },
    transition: 'background 0.14s ease, color 0.14s ease',
  } as const
  const content = (
    <>
      {icon && (
        <Box as="span" lineHeight={0} flexShrink={0} aria-hidden>
          {icon}
        </Box>
      )}
      {code && (
        <Text as="span" fontFamily="mono" fontSize="11px" color="ink.faint" flexShrink={0}>
          {code}
        </Text>
      )}
      <Text
        as="span"
        fontSize="13px"
        fontWeight={isActive ? 600 : 500}
        color="inherit"
        noOfLines={1}
        title={meta ? undefined : label}
        flex={1}
        minW={0}
      >
        {label}
      </Text>
      {end && (
        <Box as="span" flexShrink={0} lineHeight={0}>
          {end}
        </Box>
      )}
    </>
  )
  const row =
    typeof to === 'string' ? (
      <Flex as={Link} to={to} {...look}>
        {content}
      </Flex>
    ) : to ? (
      <Flex as="button" type="button" onClick={to} w="full" textAlign="left" {...look}>
        {content}
      </Flex>
    ) : (
      <Flex {...look} _hover={undefined}>
        {content}
      </Flex>
    )

  return (
    <Box as="li">
      {/* Only a row with more to say has a tooltip: a sidebar holds dozens of rows. */}
      {meta ? (
        <Tooltip
          label={<InnerSidebarItemTip label={label} meta={meta} />}
          placement="right"
          gutter={14}
          openDelay={350}
          hasArrow
        >
          {row}
        </Tooltip>
      ) : (
        row
      )}
    </Box>
  )
}
