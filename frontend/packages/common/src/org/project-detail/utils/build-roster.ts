import type { DeveloperDailySummary } from '@blacksmith/api'
import type { ProjectDeveloper } from '../data/use-org-project-reads'
import { displayName } from './display-name'
import { firstByKey } from './first-by-key'

/** A developer as the roster shows them: who they are, and how fresh their last update is. */
export interface RosterEntry {
  developer: ProjectDeveloper
  lastUpdateAt: string | null
}

/** Everyone on the project, by name, each with their most recent update. */
export function buildRoster(developers: ProjectDeveloper[], standups: DeveloperDailySummary[]): RosterEntry[] {
  const lastUpdateByDev = firstByKey(standups, (s) => s.developer.id)

  return developers
    .map((developer) => ({
      developer,
      lastUpdateAt: lastUpdateByDev.get(developer.id)?.created_at ?? null,
    }))
    .sort((a, b) => displayName(a.developer).localeCompare(displayName(b.developer)))
}
