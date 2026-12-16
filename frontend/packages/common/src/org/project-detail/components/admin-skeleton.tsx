import { Flex, Skeleton } from '@blacksmith/ui-kit'

/** Placeholder matching the view's three-block rhythm. */
export function AdminSkeleton() {
  return (
    <Flex direction="column" gap="xl">
      <Skeleton height="240px" borderRadius="lg" />
      <Skeleton height="180px" borderRadius="md" />
      <Skeleton height="220px" borderRadius="md" />
    </Flex>
  )
}
