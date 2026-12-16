import { useAuth } from '@blacksmith/auth'
import { useSignOut } from '../../sign-out/use-sign-out'

/** Who is setting up, and signing out instead: the way out before there
 *  is a workspace to go to. */
export function useSetupSignOut() {
  const { user } = useAuth()
  return { email: user?.email ?? '', ...useSignOut() }
}
