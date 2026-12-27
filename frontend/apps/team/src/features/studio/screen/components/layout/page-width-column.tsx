import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { PAGE_WIDTH } from '../../utils/page-width'

/** Content kept to the chat's width, in the middle of whatever holds it. */
export function PageWidthColumn({ children, gap }: { children: ReactNode; gap?: string }) {
  return (
    <Flex direction="column" flex={1} w="full" minW={0} maxW={PAGE_WIDTH} mx="auto" gap={gap}>
      {children}
    </Flex>
  )
}
