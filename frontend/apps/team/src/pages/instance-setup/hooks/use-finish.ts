import { signInWithEmailAndPassword } from 'firebase/auth'
import { useFinishSetup, useInstance } from '@/api/hooks/instance'
import { startFirebase } from '@/firebase'
import type { OwnerCredentials } from './use-instance-setup'

/** Finish setup, then into the app: signed in as the owner when the wizard still has their password, at the
 *  sign-in page when it does not. */
export function useFinish(code: string, owner: OwnerCredentials | null) {
  const finish = useFinishSetup(code)
  const instance = useInstance()

  const run = () =>
    finish.mutate(
      {},
      {
        onSuccess: async () => {
          if (owner) {
            await signInWithEmailAndPassword(startFirebase(instance.data?.firebase), owner.email, owner.password).catch(
              () => undefined,
            )
          }
          window.location.assign('/')
        },
      },
    )

  return { run, isFinishing: finish.isPending || finish.isSuccess, error: finish.errorMessage }
}
