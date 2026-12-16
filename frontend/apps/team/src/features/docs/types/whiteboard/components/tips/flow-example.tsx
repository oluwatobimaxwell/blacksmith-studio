import { HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { TipBlock } from './tip-block'

/** A short flowchart drawn in turn: a start, a question, and what follows. */
export function FlowExample() {
  return (
    <HStack spacing={0}>
      <TipBlock px="sm" py="xs" borderRadius="full" bg="purple.300">
        <Text fontSize="10px" color="gray.800">
          Sign up
        </Text>
      </TipBlock>
      <TipBlock at={250} w="28px" h="1px" bg="ink.faint" />
      <TipBlock
        at={450}
        boxSize="44px"
        transform="rotate(45deg)"
        display="grid"
        placeItems="center"
        borderRadius="sm"
        bg="yellow.200"
      >
        <Text fontSize="10px" color="gray.800" transform="rotate(-45deg)">
          Valid?
        </Text>
      </TipBlock>
      <TipBlock at={700} w="28px" h="1px" bg="ink.faint" />
      <TipBlock at={900} px="sm" py="xs" borderRadius="md" bg="green.300">
        <Text fontSize="10px" color="gray.800">
          Welcome
        </Text>
      </TipBlock>
    </HStack>
  )
}
