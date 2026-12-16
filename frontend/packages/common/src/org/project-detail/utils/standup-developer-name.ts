import type { DeveloperDailySummary } from '@blacksmith/api'

/** Who wrote a standup: their name, or their email when they have none. */
export function standupDeveloperName(developer: DeveloperDailySummary['developer']): string {
  return [developer.first_name, developer.last_name].filter(Boolean).join(' ') || developer.email
}
