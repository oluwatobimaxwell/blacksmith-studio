import { Center, VStack } from '@chakra-ui/react'
import { Skeleton } from '@blacksmith/ui-kit'
import { artifactMotion } from '../../utils/artifact-motion'

/** An artifact on its way before even its type is known: a quiet tile and two lines, shown only if it takes a beat. */
export function ArtifactLoading() {
  return (
    <Center flex={1} aria-busy aria-label="Loading the artifact" animation={artifactMotion.appearLate}>
      <VStack spacing="sm">
        <Skeleton boxSize="56px" borderRadius="xl" />
        <Skeleton h="14px" w="160px" borderRadius="sm" />
        <Skeleton h="10px" w="110px" borderRadius="sm" />
      </VStack>
    </Center>
  )
}
