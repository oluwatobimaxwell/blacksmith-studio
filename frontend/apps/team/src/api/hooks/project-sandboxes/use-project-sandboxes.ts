import { tasksProjectsSandboxesListOptions, useApiQuery, type TasksProjectsSandboxesListData } from '@blacksmith/api'

/** Which of the workspace's sandboxes to list: the project's, its other projects', or all of them. */
export type SandboxScope = NonNullable<NonNullable<TasksProjectsSandboxesListData['query']>['scope']>

/** How often an open list of sandboxes asks again: a turn stopping or a machine being put down takes a few seconds. */
const EVERY_MS = 4000

/** The sandboxes up or coming up in `scope`, seen from the project, and how many of the workspace's machines are in
 *  use: read while `isOpen`, and asked again every few seconds then, so a machine freed is seen to go. */
export function useProjectSandboxes(projectId: string | undefined, scope: SandboxScope, isOpen: boolean) {
  return useApiQuery({
    ...tasksProjectsSandboxesListOptions({ path: { project_id: projectId ?? '' }, query: { scope } }),
    enabled: Boolean(projectId) && isOpen,
    refetchInterval: isOpen ? EVERY_MS : false,
  })
}
