import type { AuthUser } from '../../types'

interface Account {
  id?: number | string
  email?: string
  first_name?: string
  last_name?: string
}

/** The signed-in person as Studio's account has them, over what the sign-in itself knew. */
export function accountUser(data: unknown, known: AuthUser): AuthUser {
  const account = data as Account
  const name = account.first_name ? [account.first_name, account.last_name].filter(Boolean).join(' ') : null
  return {
    ...known,
    id: String(account.id ?? known.id),
    email: account.email ?? known.email,
    displayName: name ?? known.displayName,
  }
}
