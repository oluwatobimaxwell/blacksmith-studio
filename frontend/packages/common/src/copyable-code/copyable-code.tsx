import { Box } from '@chakra-ui/react'
import { CopyButton, Text } from '@blacksmith/ui-kit'

/** Code to paste as it is, with a button that copies it whole. */
export function CopyableCode({ code, label }: { code: string; label: string }) {
  return (
    <Box position="relative" borderRadius="md" borderWidth="1px" borderColor="border.subtle" bg="surface.raised">
      <Text
        as="pre"
        variant="mono"
        fontSize="12.5px"
        lineHeight="1.6"
        whiteSpace="pre-wrap"
        overflowWrap="anywhere"
        m={0}
        py="sm"
        pl="md"
        pr="xl"
      >
        {code}
      </Text>
      <Box position="absolute" top="6px" right="6px">
        <CopyButton value={code} label={label} />
      </Box>
    </Box>
  )
}
