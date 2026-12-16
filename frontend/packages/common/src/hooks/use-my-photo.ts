import { useAuth } from '@blacksmith/auth'
import { useMe } from './use-me'

/** The signed-in person's photo: the one they put up, else the one
 *  their sign-in brought, else none for their initials. */
export function useMyPhoto(): string | undefined {
  const { user } = useAuth()
  const { data: me } = useMe()
  return me?.avatar_url || user?.photoURL || undefined
}
