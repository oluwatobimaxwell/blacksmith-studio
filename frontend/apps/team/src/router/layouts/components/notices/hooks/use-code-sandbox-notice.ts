import { useToast } from '@blacksmith/ui-kit'
import { useCancelRebuildCodebaseAccess, useCodebaseAccess, useRebuildCodebaseAccess } from '@/api/hooks/projects'
import { CODE_SANDBOX_PENDING, codeSandboxCopy } from '../utils'

/**
 * The Code Sandbox when it is not ready, and the way to rebuild it or to cancel a rebuild; null while loading and
 * once it is ready. Everything the team does with the code happens in that checkout.
 */
export function useCodeSandboxNotice(projectId: string) {
  const { data, isLoading } = useCodebaseAccess({ projectId })
  const rebuild = useRebuildCodebaseAccess(projectId)
  const cancel = useCancelRebuildCodebaseAccess(projectId)
  const toast = useToast()

  if (isLoading || !data || data.snapshot_state === 'ready') return null

  const onRebuild = () => rebuild.mutate({ path: { id: projectId } })
  // A stuck build can be stopped without waiting for the worker's timeout.
  const onCancel = () =>
    cancel.mutate(
      { path: { id: projectId } },
      {
        onSuccess: () =>
          toast({
            intent: 'success',
            title: 'Code Sandbox cancelled',
            description: "You can restart it whenever you're ready.",
          }),
        onError: (err) => toast({ intent: 'danger', title: 'Could not cancel the build', description: err.message }),
      },
    )

  if (data.snapshot_state === 'pending') {
    return { isPending: true as const, copy: CODE_SANDBOX_PENDING, onCancel, isCancelling: cancel.isPending }
  }
  return {
    isPending: false as const,
    copy: codeSandboxCopy(data.snapshot_state, data.failure_reason),
    onRebuild,
    isRebuilding: rebuild.isPending,
  }
}
