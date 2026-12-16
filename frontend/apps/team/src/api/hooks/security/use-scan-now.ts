import { projectsSecurityScansCreateMutation, useApiMutation } from '@blacksmith/api'
import { overviewKey } from './security-keys'

/** Scan the project now. Its progress arrives on the project's channel. */
export function useScanNow(projectId: string) {
  return useApiMutation({
    ...projectsSecurityScansCreateMutation(),
    invalidateKeys: [overviewKey(projectId)],
  })
}
