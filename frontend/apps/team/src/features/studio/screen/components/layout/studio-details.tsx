import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'

/** Beside the chat: where the work stands, where it runs and what it changed, scrolling as one. */
export function StudioDetails({ children }: { children: ReactNode }) {
  return (
    <Flex direction="column" h="full" w="full" minW={0} minH={0} overflowY="auto">
      {children}
    </Flex>
  )
}
