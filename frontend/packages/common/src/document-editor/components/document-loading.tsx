import { Box } from '@chakra-ui/react'
import { Skeleton, Text } from '@blacksmith/ui-kit'

interface DocumentLoadingProps {
  errorMessage: string | null
  /** What to say when it could not be opened. */
  failedText: string
}

/** A document while it loads, or why it could not. */
export function DocumentLoading({ errorMessage, failedText }: DocumentLoadingProps) {
  return (
    <Box p="lg">
      {errorMessage ? <Text variant="muted">{failedText}</Text> : <Skeleton height="420px" borderRadius="md" />}
    </Box>
  )
}
