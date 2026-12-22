import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  label: string
  /** Beside the label: the figure that sums it up. */
  meta?: string
  /** The section it opens; without one it only shows. */
  href?: string
  /** On the page itself: its name and figure in plain grey words, not small capitals. */
  isOnPage?: boolean
  children: ReactNode
}

/** One of the hero's signals: its name and figure over a small picture of it, the whole of it opening its section
 *  when it has one. */
export function Signal({ label, meta, href, isOnPage = false, children }: Props) {
  const link = href ? { as: RouterLink, to: href, _hover: { bg: 'surface.subtle' } } : {}
  return (
    <Flex
      {...link}
      role="group"
      direction="column"
      gap="sm"
      minW={0}
      p="sm"
      m="-sm"
      borderRadius="lg"
      transition="background 0.16s ease"
      _focusVisible={{ outline: '2px solid', outlineColor: 'focus', outlineOffset: '2px' }}
    >
      <Flex align="center" gap="xs">
        {isOnPage ? (
          <Text as="span" fontSize="13px" fontWeight={500} color="ink.muted">
            {label}
          </Text>
        ) : (
          <Text as="span" variant="eyebrow" color="ink.faint">
            {label}
          </Text>
        )}
        {href && (
          <Box color="ink.faint" opacity={0} transition="opacity 0.16s ease" _groupHover={{ opacity: 1 }} aria-hidden>
            <ArrowUpRight size={12} />
          </Box>
        )}
        <Flex flex={1} />
        {meta && (
          <Text
            as="span"
            fontSize={isOnPage ? '13px' : '11px'}
            fontFamily={isOnPage ? undefined : 'mono'}
            color={isOnPage ? 'ink.faint' : 'ink.muted'}
          >
            {meta}
          </Text>
        )}
      </Flex>
      {children}
    </Flex>
  )
}
