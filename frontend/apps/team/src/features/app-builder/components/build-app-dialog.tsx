import { VStack } from '@chakra-ui/react'
import { Button, Dialog, SelectField, TextareaField, TextField } from '@blacksmith/ui-kit'
import { useBuildApp } from '../hooks/use-build-app'

interface Props {
  workspaceId: string
  /** The project it is built in, when it is made from inside one; picked in the form when none. */
  projectId?: string
  onClose: () => void
}

/** Starting a new app: named, given an id, put in a project and described, then built in a new code chat there.
 *  Rendered only while open. */
export function BuildAppDialog({ workspaceId, projectId = '', onClose }: Props) {
  const form = useBuildApp(workspaceId, projectId)
  return (
    <Dialog
      isOpen
      onClose={onClose}
      size="md"
      title="Build an app"
      description="The agent builds it in a new code chat, and you watch it work in its tab as it goes."
      footer={
        <>
          <Button variant="subtle" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={form.submit} isDisabled={!form.canSubmit} isLoading={form.isSubmitting}>
            Start building
          </Button>
        </>
      }
    >
      <VStack align="stretch" spacing="md" pb="sm">
        <TextField
          label="Name"
          value={form.name}
          onChange={(event) => form.setName(event.target.value)}
          placeholder="Savings planner"
          maxLength={60}
          autoFocus
        />
        <TextField
          label="App id"
          helper="Fixed once the app is made."
          value={form.id}
          onChange={(event) => form.setId(event.target.value)}
          fontFamily="mono"
        />
        {!projectId && (
          <SelectField
            label="Project"
            helper="Its code chat opens there."
            value={form.project}
            onChange={(event) => form.setProject(event.target.value)}
            options={form.projects}
          />
        )}
        <TextareaField
          label="What should it do?"
          value={form.brief}
          onChange={(event) => form.setBrief(event.target.value)}
          placeholder="A tab that plans monthly savings, with a chart of the balance over time."
          rows={4}
        />
      </VStack>
    </Dialog>
  )
}
