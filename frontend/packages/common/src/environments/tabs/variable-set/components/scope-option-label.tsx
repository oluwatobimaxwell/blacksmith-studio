import { Check } from 'lucide-react'
import { Box, HStack, VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { VariableScope } from '../../../../variables/utils/variable-scope'

/** One place a variable can go, in the menu: its name, who reads it, and a check on the one chosen. */
export function ScopeOptionLabel({ scope, isChosen }: { scope: VariableScope<string>; isChosen: boolean }) {
  return (
    <HStack align="flex-start" spacing="sm" maxW="300px">
      <Box w="14px" pt="3px" flexShrink={0} color="accent">
        {isChosen && <Check size={14} aria-hidden />}
      </Box>
      <VStack align="flex-start" spacing="2px">
        <Text fontSize="13px" fontWeight={500}>
          {scope.label}
        </Text>
        <Text fontSize="12px" color="ink.muted" whiteSpace="normal" lineHeight="1.45">
          {scope.hint}
        </Text>
      </VStack>
    </HStack>
  )
}
