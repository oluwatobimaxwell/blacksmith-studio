import { Box, Flex, HStack, SimpleGrid, VStack } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'
import { artifactMotion } from '../../../utils/artifact-motion'

/** A page on its way, drawn as a web page's outline: its bar of links, a headline over a line and a button, and a row
 *  of cards, until its HTML arrives from storage. */
export function PageLoading() {
  return (
    <Box flex={1} bg="white" aria-busy aria-label="Loading the page" animation={artifactMotion.appearLate}>
      <Flex justify="space-between" align="center" px="xl" py="md" borderBottomWidth="1px" borderColor="gray.100">
        <Skeleton h="18px" w="96px" borderRadius="md" />
        <HStack spacing="lg">
          {[48, 56, 44].map((width) => (
            <Skeleton key={width} h="10px" w={`${width}px`} borderRadius="sm" />
          ))}
          <Skeleton h="28px" w="76px" borderRadius="md" />
        </HStack>
      </Flex>
      <VStack spacing="md" maxW="560px" mx="auto" pt="xxl" pb="xl" px="lg">
        <Skeleton h="32px" w="85%" borderRadius="md" />
        <Skeleton h="32px" w="60%" borderRadius="md" />
        <Skeleton h="12px" w="70%" borderRadius="sm" mt="xs" />
        <Skeleton h="36px" w="132px" borderRadius="md" mt="sm" />
      </VStack>
      <SimpleGrid columns={3} spacing="lg" maxW="840px" mx="auto" px="xl">
        {[0, 1, 2].map((card) => (
          <VStack
            key={card}
            align="stretch"
            spacing="sm"
            p="md"
            borderWidth="1px"
            borderColor="gray.100"
            borderRadius="lg"
          >
            <Skeleton h="72px" borderRadius="md" />
            <Skeleton h="12px" w="70%" borderRadius="sm" />
            <Skeleton h="10px" w="90%" borderRadius="sm" />
          </VStack>
        ))}
      </SimpleGrid>
    </Box>
  )
}
