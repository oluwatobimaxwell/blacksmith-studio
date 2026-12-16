import { VStack } from '@chakra-ui/react'
import { Alert, Text } from '@blacksmith/ui-kit'
import type { CodebaseProbeResult } from '@/api/hooks/projects'
import { countByType } from '../utils'
import { ProbePreview } from './probe-preview'

/** What the test found: that an agent can read the repository and what it saw there, or why it cannot. */
export function ProbeResult({ result }: { result: CodebaseProbeResult }) {
  if (!result.ok) {
    return (
      <Alert intent="warning" title="Agent can't read the repo yet">
        <VStack align="stretch" spacing="xs">
          <Text fontSize="13px">{result.message || result.reason}</Text>
          <Text fontSize="11.5px" color="ink.faint" variant="mono">
            {result.reason}
          </Text>
        </VStack>
      </Alert>
    )
  }
  const { dirs, files } = countByType(result.entries)
  return (
    <VStack align="stretch" spacing="sm">
      <Alert intent="success" title="Agent can read the repo">
        {result.message}
      </Alert>
      <Text fontSize="12.5px" color="ink.muted">
        {result.total} entries at the root: {dirs} folders, {files} files.
      </Text>
      <ProbePreview entries={result.entries} />
    </VStack>
  )
}
