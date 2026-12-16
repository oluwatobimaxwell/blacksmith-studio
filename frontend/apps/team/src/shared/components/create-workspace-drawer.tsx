import { useNavigate } from 'react-router-dom'
import { useToast } from '@blacksmith/ui-kit'
import { CreateWorkspaceDrawer as WorkspaceDrawer } from '@blacksmith/common/workspace-setup'
import { useMe } from '@/api/hooks/auth'
import { createdWorkspacePath } from '@/router/created-workspace-path'

interface CreateWorkspaceDrawerProps {
  isOpen: boolean
  onClose: () => void
}

/**
 * Create another workspace from anywhere in the app — mounted off the
 * workspace rail's "+" button. On success it lands in the new one.
 */
export function CreateWorkspaceDrawer({ isOpen, onClose }: CreateWorkspaceDrawerProps) {
  const navigate = useNavigate()
  const toast = useToast()
  const me = useMe()

  return (
    <WorkspaceDrawer
      isOpen={isOpen}
      onClose={onClose}
      defaultBillingEmail={me.data?.email ?? ''}
      onCreated={(created) => {
        toast({ intent: 'success', title: 'Workspace created' })
        navigate(createdWorkspacePath(created))
      }}
    />
  )
}
