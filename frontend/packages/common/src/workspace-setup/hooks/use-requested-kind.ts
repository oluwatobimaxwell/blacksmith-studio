import { useSearchParams } from 'react-router-dom'
import { useWorkspaceApp } from '../../workspace-app'
import type { WorkspaceKind } from '../../workspace-app/types'
import { requestedKind, WORKSPACE_KIND_PARAM } from '../utils'

/** The workspace kind the URL asks setup to start on, if it is one. */
export function useRequestedKind(): WorkspaceKind | undefined {
  const { setupKinds } = useWorkspaceApp()
  const [params] = useSearchParams()
  return requestedKind(params.get(WORKSPACE_KIND_PARAM), setupKinds)
}
