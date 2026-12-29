import { useToast } from '@blacksmith/ui-kit'
import { usePlace } from '@blacksmith/common/place'
import { useOpenSprintDraft } from '@/api/hooks/sprint-studio'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

/** Open a new draft sprint and go to its plan. */
export function useNewSprint(projectId: string) {
  const { go } = usePlace()
  const p = useBuildPath()
  const toast = useToast()
  const open = useOpenSprintDraft(projectId)
  return {
    start: () =>
      open.mutate(undefined, {
        onSuccess: (studio) => go(p.build(Path.SprintStudio, { sprintId: studio.id })),
        onError: (error) => toast({ intent: 'danger', title: 'Could not start a sprint', description: error.message }),
      }),
    isStarting: open.isPending,
  }
}
