import {
  flowBoardRetrieveQueryKey,
  flowSwitchMutation,
  flowSwitchPreviewOptions,
  flowSwitchPreviewQueryKey,
  projectsListQueryKey,
  projectsRetrieveQueryKey,
  useApiMutation,
  useApiQuery,
} from '@blacksmith/api'
import { taskInvalidationKeys } from '@blacksmith/common/queries/tasks'

/** Every change moving the project to the other mode would make, read while `enabled`. */
export function useDeliverySwitchPreview(projectId: string, enabled: boolean) {
  return useApiQuery({ ...flowSwitchPreviewOptions({ path: { project_id: projectId } }), enabled })
}

/** Move the project between Sprints and Flow. Its tickets, sprints and board all change with it. */
export function useDeliverySwitch(projectId: string) {
  return useApiMutation({
    ...flowSwitchMutation(),
    invalidateKeys: [
      projectsRetrieveQueryKey({ path: { id: projectId } }),
      projectsListQueryKey(),
      flowSwitchPreviewQueryKey({ path: { project_id: projectId } }),
      flowBoardRetrieveQueryKey({ path: { project_id: projectId } }),
      ...taskInvalidationKeys(),
    ],
  })
}
