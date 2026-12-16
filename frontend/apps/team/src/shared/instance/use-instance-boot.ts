import { useMemo } from 'react'
import { createFirebaseAuthAdapter } from '@blacksmith/auth'
import { useInstance } from '@/api/hooks/instance'
import { startFirebase } from '@/firebase'

/** Whether the instance is still to be set up and, once it is, sign-in started from the project it serves, and whether
 *  only the invited may sign up. */
export function useInstanceBoot() {
  const instance = useInstance()
  const needsSetup = !!instance.data?.needs_setup
  const isSignUpInviteOnly = !!instance.data?.sign_up_invite_only
  const authAdapter = useMemo(
    () => (instance.isLoading || needsSetup ? null : createFirebaseAuthAdapter(startFirebase(instance.data?.firebase))),
    [instance.isLoading, instance.data, needsSetup],
  )
  return { isLoading: instance.isLoading, needsSetup, authAdapter, isSignUpInviteOnly }
}
