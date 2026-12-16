import type { ReactNode } from 'react'
import { Flex } from '@chakra-ui/react'
import { quietFocusRing } from '../../theme/utils/quiet-focus-ring'

export interface PageButtonProps {
  children: ReactNode
  onClick: () => void
  /** The page the reader is on. */
  isActive?: boolean
  isDisabled?: boolean
  'aria-label'?: string
  'aria-current'?: 'page'
}

/**
 * One target in the pager — a number or an arrow.
 *
 * Borderless until it is pointed at or landed on, so a row of them
 * reads as a line of numbers rather than a row of buttons. Mono, so
 * 1 and 8 take the same room and nothing shifts underfoot.
 */
export function PageButton({
  children,
  onClick,
  isActive = false,
  isDisabled = false,
  'aria-label': ariaLabel,
  'aria-current': ariaCurrent,
}: PageButtonProps) {
  return (
    <Flex
      as="button"
      type="button"
      onClick={onClick}
      disabled={isDisabled}
      aria-label={ariaLabel}
      aria-current={ariaCurrent}
      align="center"
      justify="center"
      h="28px"
      minW="28px"
      px="6px"
      borderRadius="md"
      fontFamily="mono"
      fontSize="12.5px"
      fontWeight={isActive ? 600 : 500}
      lineHeight="1"
      bg={isActive ? 'ink' : 'transparent'}
      color={isActive ? 'surface.paper' : 'ink.muted'}
      cursor={isDisabled ? 'default' : 'pointer'}
      opacity={isDisabled ? 0.35 : 1}
      transition="background-color 0.12s ease, color 0.12s ease"
      _hover={isDisabled || isActive ? undefined : { bg: 'surface.subtle', color: 'ink' }}
      _focusVisible={quietFocusRing}
    >
      {children}
    </Flex>
  )
}
