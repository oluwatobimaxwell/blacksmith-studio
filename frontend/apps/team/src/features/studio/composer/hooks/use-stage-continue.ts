import { useFlowUnblock } from '@/api/hooks/flow'

/** Picks a Flow stage's stopped part up again where it stopped: its ticket cleared, which starts the part again. */
export function useStageContinue(taskId: string) {
  const unblock = useFlowUnblock(taskId)
  return {
    proceed: () => unblock.mutate({ path: { task_id: taskId } }),
    isContinuing: unblock.isPending,
  }
}
