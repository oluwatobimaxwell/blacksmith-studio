import type { FlexProps } from '@chakra-ui/react'

/** What is shown while another is drawn in its place: dimmed, held still, and busy to a screen reader. */
export function switchingLook(isSwitching: boolean): FlexProps {
  return {
    'aria-busy': isSwitching,
    opacity: isSwitching ? 0.5 : 1,
    pointerEvents: isSwitching ? 'none' : undefined,
    transition: 'opacity 0.15s ease',
  }
}
