import type { NewApp } from '../hooks/use-new-app'
import { BuildAppDialog } from './build-app-dialog'

/** The form a new app is made in from inside a project, while it is open. */
export function NewAppDialog({ newApp }: { newApp: NewApp }) {
  if (!newApp.isOpen) return null
  return <BuildAppDialog workspaceId={newApp.workspaceId} projectId={newApp.projectId} onClose={newApp.onClose} />
}
