import { HStack, VStack } from '@chakra-ui/react'
import { Skeleton, SkeletonCircle } from '../../../atoms/skeleton'

const SKELETON_ROWS: Array<{ widths: string[] }> = [
  { widths: ['78%', '52%'] },
  { widths: ['64%', '46%', '38%'] },
  { widths: ['72%', '40%'] },
]

/**
 * Stand-in skeletons that match the cadence of a real thread — avatar
 * bubble + meta strip + a few body lines per row. Used while the
 * initial messages load.
 */
export function LoadingSkeleton() {
  return (
    <VStack align="stretch" gap="22px" pb="md" aria-label="Loading conversation" aria-busy="true">
      {SKELETON_ROWS.map((row, idx) => (
        <HStack key={idx} align="flex-start" gap="md">
          <SkeletonCircle size="36px" flexShrink={0} />
          <VStack align="stretch" gap="8px" flex={1} maxW="520px">
            <Skeleton h="10px" w="140px" borderRadius="sm" />
            {row.widths.map((w, i) => (
              <Skeleton key={i} h="14px" w={w} borderRadius="sm" />
            ))}
          </VStack>
        </HStack>
      ))}
    </VStack>
  )
}
