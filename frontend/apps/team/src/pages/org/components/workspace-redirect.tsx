import { Navigate, useParams } from 'react-router-dom'
import type { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

/** An old address of the workspace's, sent on to where its page lives now, with whatever it named (a member). */
export function WorkspaceRedirect({ to }: { to: Path }) {
  const p = useBuildPath()
  const params = useParams()
  return <Navigate to={p.build(to, params)} replace />
}
