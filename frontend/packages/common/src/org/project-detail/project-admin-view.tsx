import { useState } from 'react'
import type { DeveloperDailySummary } from '@blacksmith/api'
import { ActivityList } from './components/activity-list'
import { AdminState } from './components/admin-state'
import { RosterList } from './components/roster-list'
import { StandupReader } from './components/standup-reader'
import { useProjectAdmin } from './hooks/use-project-admin'

export type ProjectAdminPanel = 'activity' | 'developers'

export interface ProjectAdminViewProps {
  /** The organisation the project belongs to. */
  orgId: string
  /** The real workspace project id (`organization.projects`). */
  projectId: string
  panel: ProjectAdminPanel
}

/** What a project's team has been doing, or who is on it. */
export function ProjectAdminView({ orgId, projectId, panel }: ProjectAdminViewProps) {
  const admin = useProjectAdmin(orgId, projectId)
  const [standup, setStandup] = useState<DeveloperDailySummary | null>(null)

  return (
    <AdminState admin={admin}>
      {panel === 'activity' ? (
        <ActivityList activity={admin.activity} onOpenStandup={setStandup} />
      ) : (
        <RosterList roster={admin.roster} />
      )}
      <StandupReader standup={standup} onClose={() => setStandup(null)} />
    </AdminState>
  )
}
