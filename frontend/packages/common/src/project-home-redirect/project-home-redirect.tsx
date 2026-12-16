import { Navigate, useParams } from 'react-router-dom'

/** A page this app does not have inside a project: the project's home instead of a dead end. Both apps address a
 *  project the same way. */
export function ProjectHomeRedirect() {
  const { workspaceId, projectId } = useParams<{ workspaceId: string; projectId: string }>()
  return <Navigate to={`/${workspaceId}/projects/${projectId}`} replace />
}
