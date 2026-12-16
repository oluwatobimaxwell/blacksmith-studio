import type { DeveloperDailySummary } from '@blacksmith/api'
import type { ProjectDeveloper } from '../data/use-org-project-reads'
import { standupDeveloperName } from './standup-developer-name'

/** One row of the activity feed. */
export interface ActivityEntry {
  standup: DeveloperDailySummary
  developerName: string
  avatarUrl: string
}

/** Resolves each update's author against the roster (the feed's own developer payload carries no avatar). */
export function buildActivity(standups: DeveloperDailySummary[], developers: ProjectDeveloper[]): ActivityEntry[] {
  const devById = new Map(developers.map((d) => [d.id, d]))

  return standups.map((standup) => {
    const member = devById.get(standup.developer.id)
    return {
      standup,
      developerName: member?.name || standupDeveloperName(standup.developer),
      avatarUrl: member?.avatarUrl ?? '',
    }
  })
}
