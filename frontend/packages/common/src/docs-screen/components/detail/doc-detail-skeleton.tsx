import { Flex, Skeleton } from '@blacksmith/ui-kit'

/**
 * Shaped like the document it stands in for: eyebrow, title, summary,
 * a byline, then paragraphs. The card it used to be drawn inside is
 * gone, and a bordered panel with an accent stripe was promising a
 * frame that never arrives.
 */
export function DocDetailSkeleton() {
  return (
    <Flex direction="column" gap="xl">
      <Flex direction="column" gap="md">
        <Skeleton height="11px" width="90px" borderRadius="sm" />
        <Skeleton height="36px" width="70%" borderRadius="sm" />
        <Skeleton height="17px" width="85%" borderRadius="sm" />
        <Flex align="center" gap="sm" pt="md">
          <Skeleton boxSize="28px" borderRadius="full" />
          <Skeleton height="12px" width="220px" borderRadius="sm" />
        </Flex>
      </Flex>

      <Flex direction="column" gap="md">
        <Skeleton height="15px" />
        <Skeleton height="15px" />
        <Skeleton height="15px" width="92%" borderRadius="sm" />
        <Skeleton height="15px" width="74%" borderRadius="sm" />
        <Skeleton height="15px" width="84%" borderRadius="sm" />
      </Flex>
    </Flex>
  )
}
