import { Flex } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'

/** The work column while the ticket loads: the title, what is happening on it, then the brief. */
export function TaskSkeleton() {
  return (
    <Flex direction="column" gap="xxl">
      <Flex direction="column" gap="lg">
        <Skeleton height="30px" width="70%" borderRadius="md" />
        <Skeleton height="96px" width="100%" borderRadius="lg" />
      </Flex>
      <Flex direction="column" gap="md">
        <Skeleton height="14px" width="120px" borderRadius="sm" />
        <Skeleton height="14px" width="100%" />
        <Skeleton height="14px" width="96%" />
        <Skeleton height="14px" width="82%" />
        <Skeleton height="14px" width="90%" />
      </Flex>
    </Flex>
  )
}
