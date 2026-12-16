import { Box, VStack } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'

/** The code view on its way: lines of differing length, until the page's HTML arrives to write in. */
export function PageCodeLoading() {
  return (
    <Box flex={1} p="lg" aria-busy aria-label="Loading the page">
      <VStack align="stretch" spacing="sm" maxW="560px">
        {['40%', '72%', '64%', '85%', '30%', '58%'].map((width, line) => (
          <Skeleton key={line} h="12px" w={width} borderRadius="sm" />
        ))}
      </VStack>
    </Box>
  )
}
