import { projectsSecuritySettingsPartialUpdateMutation, useApiMutation } from '@blacksmith/api'
import { overviewKey } from './security-keys'

/** Change how the project is scanned; its overview, which carries the settings, is read again. */
export function useUpdateSecuritySettings(projectId: string) {
  return useApiMutation({
    ...projectsSecuritySettingsPartialUpdateMutation(),
    invalidateKeys: [overviewKey(projectId)],
  })
}
