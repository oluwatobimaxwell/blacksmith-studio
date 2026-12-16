import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import { Box } from '@chakra-ui/react'

interface Props {
  /** Which tasks, on the left. */
  tabs: ReactNode
  /** What narrows them, on the right. */
  filters: ReactNode
}

/** The bar over the list: which tasks on the left on a hairline, what narrows them on the right. On a phone the
 *  filters drop under the tabs. */
export function MyTasksToolbar({ tabs, filters }: Props) {
  return (
    <Flex
      direction={{ base: 'column', sm: 'row' }}
      align={{ base: 'stretch', sm: 'center' }}
      justify="space-between"
      gap="sm"
      borderBottomWidth="1px"
      borderColor="border.subtle"
      pb={{ base: 'sm', sm: 0 }}
    >
      <Box h="40px">{tabs}</Box>
      {filters}
    </Flex>
  )
}
