import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { tourAnchor } from '@blacksmith/common/tour'
import { railLabel, type RailBadge, type RailMark as Mark } from '../utils'
import { RailCount } from '../rail-count'
import { RailMark } from '../rail-mark'

interface Props {
  label: string
  /** Shown in place of the label where it would not fit; the label is still what a screen reader says. */
  shortLabel?: string
  icon: ReactNode
  isActive: boolean
  /** The page it opens; without one it is a button, such as More. */
  href?: string
  badge?: RailBadge
  mark?: Mark
  tourId?: string
  /** What a screen reader says for it, when its mark means something other than a page's. */
  said?: string
  onClick?: () => void
}

/** One tab on the bar along a phone's foot: its icon on a soft pill while its page is open, and its name under it. */
export function RailTab({ label, shortLabel, icon, isActive, href, badge, mark, tourId, said, onClick }: Props) {
  const face = (
    <>
      <Box
        position="relative"
        display="grid"
        placeItems="center"
        w="52px"
        h="30px"
        borderRadius="full"
        bg={isActive ? 'surface.raised' : 'transparent'}
        transition="background 0.15s"
      >
        {icon}
        {badge && <RailCount {...badge} />}
        {mark && <RailMark kind={mark} />}
      </Box>
      <Text
        as="span"
        aria-hidden
        fontSize="11px"
        fontWeight={isActive ? 600 : 500}
        lineHeight="14px"
        maxW="full"
        noOfLines={1}
      >
        {shortLabel ?? label}
      </Text>
    </>
  )
  const look = {
    'aria-label': said ?? railLabel(label, mark),
    onClick,
    direction: 'column' as const,
    align: 'center',
    gap: '2px',
    flex: 1,
    minW: 0,
    py: 'xs',
    color: isActive ? 'ink' : 'ink.muted',
    transition: 'color 0.15s',
    sx: { WebkitTapHighlightColor: 'transparent' },
    ...tourAnchor(tourId),
  }
  return href ? (
    <Flex as={Link} to={href} aria-current={isActive ? 'page' : undefined} {...look}>
      {face}
    </Flex>
  ) : (
    <Flex as="button" type="button" {...look}>
      {face}
    </Flex>
  )
}
