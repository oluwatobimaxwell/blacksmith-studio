import type { ReactNode } from 'react'
import { Link as RouterLink } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  label: string
  /** Beside the label: the figure that sums it up. */
  meta?: string
  href: string
  children: ReactNode
}

/** One of the hero's signals: its name and figure over a small picture of it, the whole of it opening its section. */
export function Signal({ label, meta, href, children }: Props) {
  return (
    <Flex
      as={RouterLink}
      to={href}
      role="group"
      direction="column"
      gap="sm"
      minW={0}
      p="sm"
      m="-sm"
      borderRadius="lg"
      transition="background 0.16s ease"
      _hover={{ bg: 'surface.subtle' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'focus', outlineOffset: '2px' }}
    >
      <Flex align="center" gap="xs">
        <Text as="span" variant="eyebrow" color="ink.faint">
          {label}
        </Text>
        <Box color="ink.faint" opacity={0} transition="opacity 0.16s ease" _groupHover={{ opacity: 1 }} aria-hidden>
          <ArrowUpRight size={12} />
        </Box>
        <Flex flex={1} />
        {meta && (
          <Text as="span" fontFamily="mono" fontSize="11px" color="ink.muted">
            {meta}
          </Text>
        )}
      </Flex>
      {children}
    </Flex>
  )
}
