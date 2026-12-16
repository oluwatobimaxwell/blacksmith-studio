import { Flex, Skeleton, Surface } from '@blacksmith/ui-kit'

export function EmWelcomeSkeleton() {
  return (
    <Surface display="flex" flexDirection="column" gap="lg" p="xl" borderRadius="xl">
      <Flex align="center" gap="md">
        <Skeleton w="48px" h="48px" borderRadius="full" />
        <Flex direction="column" gap="sm" flex={1}>
          <Skeleton h="16px" w="160px" />
          <Skeleton h="12px" w="180px" />
        </Flex>
      </Flex>
      <Flex direction="column" gap="md">
        <Skeleton h="14px" w="40%" />
        <Flex direction="column" gap="sm">
          <Skeleton h="14px" w="full" />
          <Skeleton h="14px" w="80%" />
        </Flex>
        <Flex direction="column" gap="sm">
          <Skeleton h="14px" w="full" />
          <Skeleton h="14px" w="92%" />
          <Skeleton h="14px" w="68%" />
        </Flex>
        <Skeleton h="14px" w="80px" />
      </Flex>
    </Surface>
  )
}
