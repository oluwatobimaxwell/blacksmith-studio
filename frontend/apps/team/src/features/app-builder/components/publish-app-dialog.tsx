import { VStack } from '@chakra-ui/react'
import { Alert, Button, Dialog, TextField } from '@blacksmith/ui-kit'
import { usePublishAppDialog } from '../hooks/use-publish-app-dialog'

interface Props {
  workspaceId: string
  app: { id: string; name: string }
  onClose: () => void
}

/** Publishing an app built in Studio as a new version for the workspace, and how it is going. Rendered only while
 *  open. */
export function PublishAppDialog({ workspaceId, app, onClose }: Props) {
  const form = usePublishAppDialog(workspaceId, app.id)
  return (
    <Dialog
      isOpen
      onClose={onClose}
      size="sm"
      title={`Publish ${app.name}`}
      description="Studio builds its latest save and installs it as a new version for everyone in the workspace."
      footer={
        <>
          <Button variant="subtle" onClick={onClose}>
            Close
          </Button>
          <Button variant="primary" onClick={form.submit} isDisabled={!form.canSubmit} isLoading={form.isSubmitting}>
            Publish
          </Button>
        </>
      }
    >
      <VStack align="stretch" spacing="md" pb="sm">
        <TextField
          label="Version"
          helper={form.published ? `${form.published} was published last.` : 'Its first version.'}
          value={form.version}
          onChange={(event) => form.setVersion(event.target.value)}
          fontFamily="mono"
          autoFocus
        />
        {form.status && <Alert intent={form.status.intent}>{form.status.text}</Alert>}
      </VStack>
    </Dialog>
  )
}
