import type { ElementType, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Box, Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'
import { quietFocusRing } from '../../theme/utils/quiet-focus-ring'

export interface PageCardProps {
  /** What the card is: its name, the link that opens it. */
  title: string
  /** Beside the title: a word on how it stands, such as "Suspended". */
  titleAfter?: ReactNode
  /** Under the title, up to two lines: what it is for. */
  description?: ReactNode
  /** At the card's foot, in grey: when it changed, its version. */
  footer?: ReactNode
  /** Before the title: its mark. */
  start?: ReactNode
  /** In the top corner, over the link: its own menu or button. */
  end?: ReactNode
  /** Where the card goes. */
  to: string
  /** What `to` is drawn with, for an app whose links do more than the router's. */
  linkAs?: ElementType
  /** Held back: suspended, archived. */
  isDimmed?: boolean
}

/**
 * One thing on a page of cards, as Claude's Projects page lays them out two to a row: its mark and name, what it is for
 * and a grey foot, the whole card opening it. The name is the link, stretched over the card, so a menu in its corner
 * stays a button of its own.
 */
export function PageCard({
  title,
  titleAfter,
  description,
  footer,
  start,
  end,
  to,
  linkAs = Link,
  isDimmed = false,
}: PageCardProps) {
  return (
    <Flex
      position="relative"
      direction="column"
      gap="sm"
      minH="132px"
      p="lg"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="lg"
      opacity={isDimmed ? 0.7 : 1}
      transition="background-color 0.12s ease, border-color 0.12s ease"
      _hover={{ bg: 'surface.subtle', borderColor: 'border' }}
      sx={{ '&:has(a:focus-visible)': quietFocusRing }}
    >
      <Flex align="center" gap="sm" minW={0} pr={end ? 'xl' : 0}>
        {start}
        <Box
          as={linkAs}
          to={to}
          fontSize="15px"
          fontWeight={500}
          color="ink"
          noOfLines={1}
          minW={0}
          _hover={{ textDecoration: 'none' }}
          _focusVisible={{ outline: 'none' }}
          _after={{ content: '""', position: 'absolute', inset: 0, borderRadius: 'inherit' }}
        >
          {title}
        </Box>
        {titleAfter}
      </Flex>
      {description && (
        <Text fontSize="14px" color="ink.muted" noOfLines={2}>
          {description}
        </Text>
      )}
      {footer && (
        <Text mt="auto" fontSize="13px" color="ink.faint" noOfLines={1}>
          {footer}
        </Text>
      )}
      {end && (
        <Box position="absolute" top="md" right="md" zIndex={1}>
          {end}
        </Box>
      )}
    </Flex>
  )
}
