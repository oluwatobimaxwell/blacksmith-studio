import { Button, DrawerPanel, Flex } from '@blacksmith/ui-kit'
import { useWorkspaceApp } from '../../workspace-app'
import { useWorkspaceSetupForm } from '../hooks'
import { WorkspaceSetupForm } from './workspace-setup-form'
import { WorkspaceSubmitButton } from './workspace-submit-button'
import type { CreatedWorkspace } from '../types'

export interface CreateWorkspaceDrawerProps {
  isOpen: boolean
  onClose: () => void
  defaultBillingEmail: string
  onCreated: (workspace: CreatedWorkspace) => void
}

const FORM_ID = 'create-workspace-form'

/** Another workspace, from anywhere in the app: the same choice as
 *  first-time setup, in a side drawer like the app's other forms. */
export function CreateWorkspaceDrawer({ isOpen, onClose, defaultBillingEmail, onCreated }: CreateWorkspaceDrawerProps) {
  const app = useWorkspaceApp()
  const setup = useWorkspaceSetupForm({
    // Another workspace: everybody has a personal one already.
    initialKind: app.kinds.find((kind) => kind !== 'personal'),
    defaultBillingEmail,
    onCreated: (workspace) => {
      close()
      onCreated(workspace)
    },
  })

  const close = () => {
    setup.reset()
    onClose()
  }

  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={close}
      size="md"
      eyebrow="Workspace"
      title="New workspace"
      subtitle={`A workspace has its own plan, members and projects.${setup.asksKind ? ' What is this one for?' : ''}`}
      footer={
        <Flex justify="flex-end" gap="sm">
          <Button variant="subtle" size="sm" type="button" onClick={close}>
            Cancel
          </Button>
          <WorkspaceSubmitButton setup={setup} label="Create workspace" size="sm" form={FORM_ID} />
        </Flex>
      }
    >
      <WorkspaceSetupForm setup={setup} formId={FORM_ID} />
    </DrawerPanel>
  )
}
