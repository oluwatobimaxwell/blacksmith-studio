import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { Text } from '../../atoms/text'

export interface FloatingBarProps {
  /** What stands to be done, in a line: "Unsaved changes", "2.1 GB chosen". */
  children: ReactNode
  /** The buttons that do it, at the bar's end. */
  actions: ReactNode
  /** Hidden, it keeps its place in the column so nothing below it jumps when it comes in. */
  isShown?: boolean
}

/**
 * A bar that floats at the foot of a page's column while there is
 * something to act on: a line saying what, and the buttons that do it.
 * It sticks to the bottom of the view as the column scrolls under it.
 */
export function FloatingBar({ children, actions, isShown = true }: FloatingBarProps) {
  return (
    <Flex
      position="sticky"
      bottom="md"
      mb="md"
      zIndex={2}
      align="center"
      justify="space-between"
      gap="md"
      px="lg"
      py="sm"
      borderRadius="lg"
      borderWidth="1px"
      borderColor="border.subtle"
      bg="surface.raised"
      boxShadow="md"
      opacity={isShown ? 1 : 0}
      transform={isShown ? 'translateY(0)' : 'translateY(8px)'}
      pointerEvents={isShown ? 'auto' : 'none'}
      transition="transform 180ms ease, opacity 180ms ease"
      aria-hidden={!isShown}
    >
      <Text fontSize="13px" color="ink.muted" minW={0}>
        {children}
      </Text>
      <Flex gap="sm" flexShrink={0}>
        {actions}
      </Flex>
    </Flex>
  )
}
