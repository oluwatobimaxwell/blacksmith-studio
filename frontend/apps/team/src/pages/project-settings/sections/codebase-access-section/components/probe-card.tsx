import { Activity } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import { Alert, Button, SettingsCard } from '@blacksmith/ui-kit'
import type { CodebaseProbeResult } from '@/api/hooks/projects'
import { ProbeResult } from './probe-result'

interface ProbeCardProps {
  result: CodebaseProbeResult | null
  isProbing: boolean
  onProbe: () => void
  probeError: string | null
  /** Off while GitHub is not ready: the agent's tool would only fail as the checks above already say. */
  isGithubReady: boolean
}

/** Running the tool an agent uses on the repository's root, to see whether it can read the code right now. */
export function ProbeCard({ result, isProbing, onProbe, probeError, isGithubReady }: ProbeCardProps) {
  const hasBody = Boolean(probeError || result)
  return (
    <SettingsCard
      title="Test agent access"
      description="Runs the tool an agent uses on the repo's root. A green result means an agent can read your code right now."
      action={
        <Button
          variant="subtle"
          size="sm"
          leftIcon={<Activity size={13} />}
          isLoading={isProbing}
          loadingText="Testing…"
          onClick={onProbe}
          isDisabled={isProbing || !isGithubReady}
        >
          Test access
        </Button>
      }
    >
      {hasBody && (
        <Flex direction="column" gap="md">
          {probeError && (
            <Alert intent="warning" title="Couldn't run the probe">
              {probeError}
            </Alert>
          )}
          {result && <ProbeResult result={result} />}
        </Flex>
      )}
    </SettingsCard>
  )
}
