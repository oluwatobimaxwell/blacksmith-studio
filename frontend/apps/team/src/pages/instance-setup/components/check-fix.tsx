import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

/** A failed check opened: how to fix it. */
export function CheckFix({ fix }: { fix: string }) {
  return (
    <Box mt="sm" ml="28px" p="md" borderRadius="lg" bg="surface.subtle">
      <Text fontSize="sm" fontWeight="semibold" whiteSpace="pre-wrap">
        {fix}
      </Text>
    </Box>
  )
}
