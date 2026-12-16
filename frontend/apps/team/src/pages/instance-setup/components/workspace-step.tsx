import { VStack } from '@chakra-ui/react'
import { Button, Flex, TextField } from '@blacksmith/ui-kit'
import { useWorkspaceForm } from '../hooks'
import { FieldGroupCard } from './field-group-card'
import { StepActions } from './step-actions'
import { StepHeading } from './step-heading'

interface Props {
  code: string
  index: number
  savedName: string
  onDone: () => void
  onBack?: () => void
}

/** The first workspace's name. Members are invited from inside it once setup is finished. */
export function WorkspaceStep({ code, index, savedName, onDone, onBack }: Props) {
  const form = useWorkspaceForm(code, savedName, onDone)
  return (
    <VStack align="stretch" spacing="xl">
      <StepHeading
        index={index}
        title="Workspace"
        description="Usually your company or team's name. You invite people from inside it once setup is finished."
      />
      <Flex as="form" direction="column" gap="md" w="full" onSubmit={form.submit}>
        <FieldGroupCard>
          <TextField
            label="Workspace name"
            value={form.name}
            error={form.error ?? undefined}
            onChange={(event) => form.setName(event.target.value)}
            isRequired
          />
        </FieldGroupCard>
        <StepActions onBack={onBack}>
          <Button type="submit" variant="primary" isLoading={form.isSaving}>
            Save and continue
          </Button>
        </StepActions>
      </Flex>
    </VStack>
  )
}
