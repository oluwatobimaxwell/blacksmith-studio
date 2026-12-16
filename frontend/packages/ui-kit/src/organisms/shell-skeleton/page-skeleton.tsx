import { VStack } from '@chakra-ui/react'
import { Skeleton } from '../../atoms/skeleton'

/** A page's placeholder, inside a frame that is already there. */
export function PageSkeleton() {
  return (
    <VStack flex={1} align="stretch" spacing="lg" px="xl" py="xxl" maxW="1200px" mx="auto" w="full">
      <Skeleton h="32px" w="40%" />
      <Skeleton h="160px" borderRadius="xl" />
      <Skeleton h="120px" borderRadius="xl" />
    </VStack>
  )
}
