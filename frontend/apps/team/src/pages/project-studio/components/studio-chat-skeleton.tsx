import { Box, VStack } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'

/** The chat's place while it is not known yet: its bar, a few messages and the composer. */
export function StudioChatSkeleton() {
  return (
    <VStack flex={1} minW={0} align="stretch" spacing="lg" p="lg" aria-busy aria-label="Loading the chat">
      <Skeleton height="28px" width="40%" borderRadius="md" />
      <Box flex={1}>
        <VStack align="stretch" spacing="md" maxW="720px" mx="auto" pt="xl">
          <Skeleton height="56px" width="70%" borderRadius="lg" />
          <Skeleton height="88px" width="85%" borderRadius="lg" alignSelf="flex-end" />
          <Skeleton height="56px" width="60%" borderRadius="lg" />
        </VStack>
      </Box>
      <Skeleton height="96px" maxW="720px" w="full" mx="auto" borderRadius="lg" />
    </VStack>
  )
}
