import { Flex, VStack } from '@chakra-ui/react'
import { Skeleton } from '../../atoms/skeleton'
import { PageSkeleton } from './page-skeleton'

/** The app's frame, drawn before anything behind it has loaded: the
 *  sidebar and a page, as placeholders. A blank screen reads as broken;
 *  this reads as on its way. */
export function ShellSkeleton() {
  return (
    <Flex h="100dvh" w="full" bg="surface.canvas" role="status" aria-busy="true" aria-label="Loading">
      <VStack
        display={{ base: 'none', md: 'flex' }}
        w="248px"
        flexShrink={0}
        align="stretch"
        spacing="sm"
        p="md"
        bg="surface.sidebar"
      >
        <Skeleton h="28px" w="70%" />
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} h="20px" />
        ))}
      </VStack>
      <PageSkeleton />
    </Flex>
  )
}
