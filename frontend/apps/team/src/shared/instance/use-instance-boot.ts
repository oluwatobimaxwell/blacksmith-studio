import { useMemo } from 'react'
import { useInstance } from '@/api/hooks/instance'
import { signInAdapter } from './utils/sign-in-adapter'

/** Whether the instance is still to be set up and, once it is, sign-in started the way it offers, and whether
 *  only the invited may sign up. */
export function useInstanceBoot() {
  const instance = useInstance()
  const needsSetup = !!instance.data?.needs_setup
  const isSignUpInviteOnly = !!instance.data?.sign_up_invite_only
  const authAdapter = useMemo(
    () => (instance.isLoading || needsSetup ? null : signInAdapter(instance.data)),
    [instance.isLoading, instance.data, needsSetup],
  )
  return { isLoading: instance.isLoading, needsSetup, authAdapter, isSignUpInviteOnly }
}
