import { sprintStudioUpdateMutation, type StudioPlanRequest } from '@blacksmith/api'
import { useQueryClient } from '@tanstack/react-query'
import { tasksListQueryKeyPrefix } from '@blacksmith/common/queries/tasks'
import { sprintsListQueryKeyPrefix } from '@/api/hooks/sprints'
import { useStudioMutation } from './use-studio-mutation'
import { sprintDraftsKeyPrefix } from './keys'

/** Save the sprint whole, as the plan reads: its fields and every task, in order. */
export function useSaveSprintPlan(sprintId: string) {
  const queryClient = useQueryClient()
  return useStudioMutation(
    sprintId,
    sprintStudioUpdateMutation(),
    (plan: StudioPlanRequest) => ({ path: { sprint_id: sprintId }, body: plan }),
    () => {
      for (const queryKey of [sprintDraftsKeyPrefix(), sprintsListQueryKeyPrefix(), tasksListQueryKeyPrefix()]) {
        void queryClient.invalidateQueries({ queryKey })
      }
    },
  )
}
