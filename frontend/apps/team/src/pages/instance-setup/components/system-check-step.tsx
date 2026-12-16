import { VStack } from '@chakra-ui/react'
import { RotateCw } from 'lucide-react'
import { Alert, Button, Skeleton } from '@blacksmith/ui-kit'
import { useSetupChecks } from '@/api/hooks/instance'
import { checkSummary } from '../utils'
import { CheckGroups } from './check-groups'
import { StepActions } from './step-actions'
import { StepHeading } from './step-heading'

interface Props {
  code: string
  index: number
  onDone: () => void
}

/** The server checked before anything is asked of the owner. */
export function SystemCheckStep({ code, index, onDone }: Props) {
  const checks = useSetupChecks(code)
  const results = checks.data ?? []
  return (
    <VStack align="stretch" spacing="xl">
      <StepHeading
        index={index}
        title="System check"
        description={checks.data ? checkSummary(results) : 'Checking the server.'}
      />
      {checks.isLoading ? <Skeleton h="320px" borderRadius="xl" /> : <CheckGroups checks={results} />}
      {checks.errorMessage && <Alert intent="danger">{checks.errorMessage}</Alert>}
      <StepActions>
        <Button
          variant="secondary"
          leftIcon={<RotateCw size={14} aria-hidden />}
          onClick={() => checks.refetch()}
          isLoading={checks.isFetching && !checks.isLoading}
        >
          Check again
        </Button>
        <Button
          variant="primary"
          onClick={onDone}
          isDisabled={checks.isLoading || results.some((check) => check.blocks_setup)}
        >
          Continue
        </Button>
      </StepActions>
    </VStack>
  )
}
