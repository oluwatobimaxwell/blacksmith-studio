import { Flex, Skeleton } from '@blacksmith/ui-kit'

/**
 * Skeleton that matches the new `SprintHeaderBar` shape — a slim row
 * with title placeholder + status placeholder, a goal placeholder,
 * and the hairline progress rail's track. Replaces the older
 * dual-card `HeroSkeleton` so the loading state previews the page
 * the apprentice is about to see.
 */
export function HeaderSkeleton() {
  return (
    <Flex direction="column" gap="md">
      <Flex justify="space-between" align="flex-start" gap="lg" wrap="wrap">
        <Flex direction="column" gap="xs" flex={1} minW={0}>
          <Skeleton h="22px" w="60%" maxW="320px" borderRadius="xs" />
          <Skeleton h="14px" w="90%" maxW="560px" borderRadius="xs" mt="sm" />
        </Flex>
        <Skeleton h="14px" w="180px" borderRadius="xs" />
      </Flex>
      <Skeleton h="2px" w="full" borderRadius="full" />
    </Flex>
  )
}
