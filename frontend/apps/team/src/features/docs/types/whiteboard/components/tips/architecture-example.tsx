import { HStack, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { ARCHITECTURE_PARTS as PARTS } from '../../utils/tip-examples'
import { TipBlock } from './tip-block'

/** A system's architecture drawn in turn: its parts, each linked to the next. */
export function ArchitectureExample() {
  return (
    <VStack
      spacing={0}
      align="center"
      p="sm"
      borderWidth="1px"
      borderStyle="dashed"
      borderColor="border.subtle"
      borderRadius="lg"
    >
      <Text fontSize="10px" color="ink.muted" alignSelf="flex-start" mb="xs">
        Cloud
      </Text>
      <HStack spacing={0}>
        {PARTS.map((part, index) => (
          <HStack key={part.label} spacing={0}>
            {index > 0 && <TipBlock at={index * 400 - 150} w="20px" h="1px" bg="ink.faint" />}
            <TipBlock at={index * 400} px="sm" py="xs" borderRadius={part.radius} bg={part.bg}>
              <Text fontSize="10px" color="gray.800">
                {part.label}
              </Text>
            </TipBlock>
          </HStack>
        ))}
      </HStack>
    </VStack>
  )
}
