import { Navigate, useLocation, useParams } from 'react-router-dom'
import { buildPath, Path } from '@/router/paths'
import { currentOrgPath } from './utils/current-org-path'

/** An address from before the org area joined the workspace, sent to where its page is now. */
export default function OrgLegacyRedirect() {
  const { workspaceId = '', '*': rest = '' } = useParams()
  const { search, hash } = useLocation()
  const home = buildPath(Path.Overview, { workspaceId })
  const path = currentOrgPath(rest)
  return <Navigate to={`${home}${path ? `/${path}` : ''}${search}${hash}`} replace />
}
