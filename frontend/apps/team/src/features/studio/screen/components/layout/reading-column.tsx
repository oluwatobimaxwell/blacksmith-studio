import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { PAGE_WIDTH } from '../../utils/page-width'

/** A studio page that reads top to bottom: it scrolls, and keeps to the chat's width in the middle of the page. */
export function ReadingColumn({ children }: { children: ReactNode }) {
  return (
    <Flex direction="column" flex={1} minH={0} overflowY="auto" p="lg">
      <Flex direction="column" flex={1} w="full" maxW={PAGE_WIDTH} mx="auto">
        {children}
      </Flex>
    </Flex>
  )
}
