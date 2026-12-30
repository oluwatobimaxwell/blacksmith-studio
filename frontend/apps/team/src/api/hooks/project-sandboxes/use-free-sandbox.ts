import { tasksProjectsSandboxesFreeMutation, tasksProjectsSandboxesListQueryKey, useApiMutation } from '@blacksmith/api'

/** Free a sandbox, through its own project: at once when nothing works in it, by stopping the agent's turn in it with
 *  `stop_turn`. The lists read from `projectId`, whatever their scope, are read again after. */
export function useFreeSandbox(projectId: string) {
  return useApiMutation({
    ...tasksProjectsSandboxesFreeMutation(),
    invalidateKeys: [tasksProjectsSandboxesListQueryKey({ path: { project_id: projectId } })],
  })
}
