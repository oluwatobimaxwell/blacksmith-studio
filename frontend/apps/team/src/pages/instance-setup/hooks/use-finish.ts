import { useFinishSetup, useInstance } from '@/api/hooks/instance'
import { signInAdapter } from '@/shared/instance'
import type { OwnerCredentials } from './use-instance-setup'

/** Finish setup, then into the app: signed in as the owner, the way the instance now signs in, when the wizard still
 *  has their password; at the sign-in page when it does not. */
export function useFinish(code: string, owner: OwnerCredentials | null) {
  const finish = useFinishSetup(code)
  const instance = useInstance()

  const run = () =>
    finish.mutate(
      {},
      {
        onSuccess: async () => {
          if (owner) {
            const { data } = await instance.refetch()
            await signInAdapter(data).signInWithEmail(owner.email, owner.password)
          }
          window.location.assign('/')
        },
      },
    )

  return { run, isFinishing: finish.isPending || finish.isSuccess, error: finish.errorMessage }
}
