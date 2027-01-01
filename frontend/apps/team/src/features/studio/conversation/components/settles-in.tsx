import { Box } from '@chakra-ui/react'
import type { ReactNode } from 'react'
import { enterMotion } from '@/shared/utils/enter-motion'

interface Props {
  /** Just answered here: it comes in where the card was, rather than snapping into place. */
  isFresh: boolean
  children: ReactNode
}

/** What a settled question or plan shows, rising into place when it has just been answered here. */
export function SettlesIn({ isFresh, children }: Props) {
  return <Box animation={isFresh ? enterMotion.rise : undefined}>{children}</Box>
}
