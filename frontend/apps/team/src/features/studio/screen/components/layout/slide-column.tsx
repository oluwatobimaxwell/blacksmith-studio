import type { ReactNode } from 'react'
import { Box, type ResponsiveValue } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'

interface Props {
  label: string
  isOpen: boolean
  /** Its width when open; its content keeps it while the column slides, so nothing reflows on the way. */
  width: ResponsiveValue<string>
  /** The edge it sits on, where its rule goes. */
  edge: 'left' | 'right'
  bg?: string
  children: ReactNode
}

/** A column beside the studio's chat that slides open and shut, as the tabs do, rather than popping in. Out of reach
 *  of the keyboard and screen readers while shut. */
export function SlideColumn({ label, isOpen, width, edge, bg, children }: Props) {
  return (
    <Box
      as="aside"
      aria-label={label}
      aria-hidden={!isOpen}
      inert={!isOpen}
      w={isOpen ? width : 0}
      flexShrink={0}
      minH={0}
      overflow="hidden"
      transition="width 0.24s ease"
      bg={bg}
      borderColor="border.subtle"
      borderLeftWidth={edge === 'right' && isOpen ? { base: 0, md: '1px' } : 0}
      borderRightWidth={edge === 'left' && isOpen ? { base: 0, md: '1px' } : 0}
    >
      <Flex direction="column" h="full" w={width} minH={0}>
        {children}
      </Flex>
    </Box>
  )
}
