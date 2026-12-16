import { projectsSecurityFindingsMuteCreateMutation, useApiMutation } from '@blacksmith/api'
import { findingsKey, overviewKey } from './security-keys'

/** Mute findings judged not a problem, or open them again. */
export function useMuteFindings(projectId: string) {
  return useApiMutation({
    ...projectsSecurityFindingsMuteCreateMutation(),
    invalidateKeys: [findingsKey(projectId), overviewKey(projectId)],
  })
}
