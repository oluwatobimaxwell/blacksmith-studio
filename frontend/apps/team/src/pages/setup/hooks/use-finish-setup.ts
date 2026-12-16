import { useCallback } from 'react'
import { useFinishProjectSetup } from '@/api/hooks/projects'

interface UseFinishSetupArgs {
  projectId: string
  /** Where they land once setup is complete. */
  onFinished: () => void
}

/** Finishing a team project's setup, for one left unfinished. */
export function useFinishSetup({ projectId, onFinished }: UseFinishSetupArgs) {
  const mutation = useFinishProjectSetup(projectId)

  const finish = useCallback(() => {
    mutation.mutate({ path: { id: projectId }, body: {} }, { onSuccess: onFinished })
  }, [mutation, projectId, onFinished])

  return { finish, isFinishing: mutation.isPending, errorMessage: mutation.errorMessage }
}
