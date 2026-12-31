import { tasksProjectsSandboxesFreeMutation, useApiMutation } from '@blacksmith/api'

/** Free a sandbox, through its own project: at once when nothing works in it, by stopping the agent's turn in it with
 *  `stop_turn`. Freeing is queued, so the lists of sandboxes read again when the workspace says one changed. */
export function useFreeSandbox() {
  return useApiMutation(tasksProjectsSandboxesFreeMutation())
}
