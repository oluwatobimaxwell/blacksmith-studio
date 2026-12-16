import { useMemo } from 'react'
import { Box } from '@chakra-ui/react'
import { LogViewer, numberedLines } from '@blacksmith/common/log-viewer'
import { Text } from '@blacksmith/ui-kit'

interface Props {
  output: string
  error: string
}

/** What a command printed on the server, as a deploy's log reads, and why it did not finish when it did not. */
export function ServerCommandOutput({ output, error }: Props) {
  const lines = useMemo(() => numberedLines(output ? output.split('\n') : []), [output])

  return (
    <Box borderRadius="md" overflow="hidden">
      {error && (
        <Text fontSize="13px" color="danger" mb="sm">
          {error}
        </Text>
      )}
      <LogViewer lines={lines} emptyLabel="It printed nothing." maxH="280px" />
    </Box>
  )
}
