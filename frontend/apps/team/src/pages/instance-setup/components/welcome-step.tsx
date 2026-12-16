import { VStack } from '@chakra-ui/react'
import { CopyableCode } from '@blacksmith/common/copyable-code'
import { Alert, Button, TextField } from '@blacksmith/ui-kit'
import { useCodeForm } from '../hooks'
import { SETUP_CODE_COMMAND } from '../utils'
import { FieldGroupCard } from './field-group-card'
import { StepActions } from './step-actions'
import { StepHeading } from './step-heading'

interface Props {
  onCode: (code: string) => void
  error: string | null
}

/** What Blacksmith Studio is, and the code that opens setup. */
export function WelcomeStep({ onCode, error }: Props) {
  const form = useCodeForm(onCode)
  return (
    <VStack as="form" align="stretch" spacing="xl" onSubmit={form.submit}>
      <StepHeading
        index={0}
        title="Welcome"
        description="Blacksmith Studio is where a software team plans, builds, ships and secures its work with AI agents. Setting it up takes about fifteen minutes."
      />
      <FieldGroupCard>
        <TextField
          label="Setup code"
          helper="The installer printed it. To print a new one, run this on the server:"
          value={form.draft}
          onChange={(event) => form.setDraft(event.target.value)}
          autoFocus
          autoComplete="off"
        />
        <CopyableCode code={SETUP_CODE_COMMAND} label="Copy the command" />
      </FieldGroupCard>
      {error && <Alert intent="danger">{error}</Alert>}
      <StepActions>
        <Button type="submit" variant="primary" isDisabled={!form.canSubmit}>
          Start setup
        </Button>
      </StepActions>
    </VStack>
  )
}
