import type { AppInWorkspace } from '../../utils'
import { AppFactsCard } from './app-facts-card'

/** How the app stands in this workspace: whether it is on, where it shows, and the projects it is on for. */
export function AppWorkspaceCard({ workspace }: { workspace: AppInWorkspace }) {
  return (
    <AppFactsCard
      title="In this workspace"
      facts={[
        { label: 'Status', value: workspace.isSuspended ? 'Suspended' : 'On' },
        { label: 'Shows in', value: workspace.showsIn },
        { label: 'Projects', value: workspace.projects },
      ]}
    />
  )
}
