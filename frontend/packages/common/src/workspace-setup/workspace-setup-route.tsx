import { Center } from '@chakra-ui/react'
import { Navigate } from 'react-router-dom'
import { Spinner } from '@blacksmith/ui-kit'
import { useAppWorkspaces } from '../hooks/use-current-workspace'
import { useRequestedKind } from './hooks'
import type { CreatedWorkspace } from './types'
import { WorkspaceSetupPage } from './workspace-setup-page'

/** Setup, for an account with no workspace of this app, or one the other app sent here to set up a kind (`?kind=`);
 *  anyone else goes home. */
export function WorkspaceSetupRoute({ onCreated }: { onCreated: (workspace: CreatedWorkspace) => void }) {
  const { workspaces, isLoading } = useAppWorkspaces()
  const requested = useRequestedKind()

  if (isLoading) {
    return (
      <Center minH="screen">
        <Spinner size="md" />
      </Center>
    )
  }
  if (workspaces.length && !requested) return <Navigate to="/" replace />

  return <WorkspaceSetupPage onCreated={onCreated} />
}
