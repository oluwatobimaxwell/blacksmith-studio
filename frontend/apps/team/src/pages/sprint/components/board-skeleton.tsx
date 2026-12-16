import { Box, SimpleGrid } from '@chakra-ui/react'
import { Flex, Skeleton, Surface } from '@blacksmith/ui-kit'
import type { BoardView } from '../hooks'

const ROWS = 6
const LANES = 4

/** A board while its tasks load, in the shape it will take: the toolbar, then the list's rows or the board's lanes, so
 *  an empty board is never said before the tasks are known. */
export function BoardSkeleton({ view }: { view: BoardView }) {
  return (
    <Flex direction="column" gap="lg" aria-busy aria-label="Loading tasks">
      <Flex gap="sm">
        {[72, 88, 80, 96].map((width) => (
          <Skeleton key={width} h="28px" w={`${width}px`} borderRadius="full" />
        ))}
      </Flex>
      {view === 'table' ? (
        <Surface p={0} borderRadius="xl" overflow="hidden">
          {Array.from({ length: ROWS }, (_, index) => (
            <Flex
              key={index}
              align="center"
              gap="md"
              px="lg"
              py="md"
              borderTopWidth={index ? '1px' : 0}
              borderColor="border.subtle"
            >
              <Skeleton boxSize="14px" borderRadius="full" />
              <Skeleton h="12px" w="56px" />
              <Skeleton h="12px" flex={1} maxW="420px" />
              <Box flex={1} />
              <Skeleton boxSize="22px" borderRadius="full" />
            </Flex>
          ))}
        </Surface>
      ) : (
        <SimpleGrid columns={{ base: 1, md: LANES }} spacing="md">
          {Array.from({ length: LANES }, (_, index) => (
            <Skeleton key={index} h="280px" borderRadius="lg" />
          ))}
        </SimpleGrid>
      )}
    </Flex>
  )
}
