import { Box } from '@chakra-ui/react'
import { Flex, LoadingSkeleton } from '@blacksmith/ui-kit'
import { PAGE_WIDTH } from '../../screen/utils/page-width'

/** A chat while its messages load: the thread's shape in its own column, so neither its welcome nor a jump shows. */
export function ChatLoading() {
  return (
    <Box flex={1} minH={0} overflow="hidden" px="lg">
      <Flex direction="column" w="full" maxW={PAGE_WIDTH} mx="auto" py="lg">
        <LoadingSkeleton />
      </Flex>
    </Box>
  )
}
