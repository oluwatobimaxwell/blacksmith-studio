import { Outlet } from 'react-router-dom'
import { Skeleton } from '@blacksmith/ui-kit'
import { useCurrentWorkspace } from '@/shared/hooks'
import { OrgProvider } from './components/org-context'

/** The workspace's pages outside its projects, given the workspace from what everyone in it can read, so a member
 *  waits on no request of a manager's to see their own home. */
export default function OrgScope() {
  const { workspaceId, workspace } = useCurrentWorkspace()

  if (!workspaceId || !workspace) return <Skeleton h="164px" borderRadius="lg" m="lg" />
  const organization = { id: workspace.id, name: workspace.name }
  return (
    <OrgProvider value={{ workspaceId, organization }}>
      <Outlet />
    </OrgProvider>
  )
}
