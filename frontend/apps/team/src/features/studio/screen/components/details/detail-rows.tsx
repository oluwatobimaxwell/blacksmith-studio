import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'

/** A section's rows, one under the other, on no ground of their own. */
export function DetailRows({ children }: { children: ReactNode }) {
  return <Flex direction="column">{children}</Flex>
}
