import { parseApiError, ScheduleEnum, type PatchedSecuritySettingsRequest } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useSecurityOverview, useUpdateSecuritySettings } from '@/api/hooks/security'
import { useCurrentProject } from '@/shared/hooks'

/** The project's security settings, each saved as it is changed and shown at once while it saves: whether pushes
 *  scan it, and how often it is scanned on a clock; and whether the reader may change them. */
export function useSecuritySettings(projectId: string) {
  const toast = useToast()
  const { project } = useCurrentProject()
  const overview = useSecurityOverview(projectId)
  const update = useUpdateSecuritySettings(projectId)
  const shown = { ...overview.data?.settings, ...(update.isPending ? update.variables?.body : undefined) }
  const save = (body: PatchedSecuritySettingsRequest) =>
    update.mutate(
      { path: { project_id: projectId }, body },
      {
        onError: (error) =>
          toast({ intent: 'danger', title: 'Could not save', description: parseApiError(error).message }),
      },
    )
  return {
    isLoading: overview.isLoading,
    /** The settings could not be read: shown as such, never as settings the reader may not change. */
    isError: overview.isError,
    canManage: Boolean(project?.can_manage),
    isSaving: update.isPending,
    scanOnPush: shown.scan_on_push ?? true,
    schedule: shown.schedule ?? ScheduleEnum.DAILY,
    setScanOnPush: (scanOnPush: boolean) => save({ scan_on_push: scanOnPush }),
    setSchedule: (schedule: ScheduleEnum) => save({ schedule }),
  }
}
