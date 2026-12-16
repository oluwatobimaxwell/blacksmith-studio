import type { WorkingStyleEnum } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useStudioSettings, useUpdateStudioSettings } from '@/api/hooks/studio-settings'
import { useCurrentProject } from '@/shared/hooks'
import { workingStyleOption } from '../utils/working-styles'

/** The developer's working style in this workspace, for the composer's style menu. A choice shows at once and is
 *  saved behind it. */
export function useWorkingStyle() {
  const toast = useToast()
  const { workspaceId = '' } = useCurrentProject()
  const { data } = useStudioSettings(workspaceId)
  const update = useUpdateStudioSettings(workspaceId)
  const value = update.isPending ? update.variables?.body?.working_style : data?.working_style

  return {
    style: workingStyleOption(value),
    choose: (style: WorkingStyleEnum) => {
      if (style === value) return
      update.mutate(
        { path: { org_id: workspaceId }, body: { working_style: style } },
        {
          onError: (error) =>
            toast({ intent: 'danger', title: 'Could not save your studio settings', description: error.message }),
        },
      )
    },
  }
}

export type WorkingStyle = ReturnType<typeof useWorkingStyle>
