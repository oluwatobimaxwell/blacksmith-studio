import { Navigate } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'

/** The project's own address, which opens its overview. */
export function ProjectIndexRedirect() {
  return <Navigate to={useBuildPath().build(Path.ProjectOverview)} replace />
}
