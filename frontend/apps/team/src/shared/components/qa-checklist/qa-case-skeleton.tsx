import { Flex } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'

/** A test case on its way: the result badge, the title, its steps and what should happen. */
export function QaCaseSkeleton() {
  return (
    <Flex direction="column" gap="lg" aria-busy="true" aria-label="Loading the test case">
      <Flex direction="column" gap="sm">
        <Skeleton h="20px" w="72px" borderRadius="full" />
        <Skeleton h="20px" w="90%" />
        <Skeleton h="20px" w="60%" />
        <Skeleton h="12px" w="140px" />
      </Flex>
      <Skeleton h="36px" borderRadius="md" />
      <Flex direction="column" gap="sm">
        <Skeleton h="10px" w="48px" />
        <Skeleton h="14px" w="85%" />
        <Skeleton h="14px" w="75%" />
        <Skeleton h="14px" w="80%" />
      </Flex>
      <Skeleton h="72px" borderRadius="md" />
    </Flex>
  )
}
