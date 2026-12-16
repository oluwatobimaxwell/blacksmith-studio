import { HStack, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { RETRO_COLUMNS as COLUMNS } from '../../utils/tip-examples'
import { TipBlock } from './tip-block'

/** A retro's three columns filling with notes. */
export function RetroExample() {
  return (
    <HStack spacing="xs" align="end">
      {COLUMNS.map((column, index) => (
        <VStack key={column.title} spacing="xs">
          <Text fontSize="11px" color="ink.muted">
            {column.title}
          </Text>
          <TipBlock
            at={index * 120}
            w="64px"
            h="84px"
            p="xs"
            borderRadius="md"
            borderWidth="1px"
            borderColor={column.tint}
            bg="surface.subtle"
          >
            {column.note && (
              <TipBlock at={500 + index * 300} px="xs" py="2px" borderRadius="sm" bg={column.noteBg} boxShadow="sm">
                <Text fontSize="10px" color="gray.800" lineHeight="short">
                  {column.note}
                </Text>
              </TipBlock>
            )}
          </TipBlock>
        </VStack>
      ))}
    </HStack>
  )
}
