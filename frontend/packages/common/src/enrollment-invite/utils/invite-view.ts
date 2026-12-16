import type { InviteState } from '../types'
import { emailsMatch } from './invite-state'

/** What the page offers: the invite to accept, a way to sign in first,
 *  a way out of the wrong account, or why it can no longer be used. */
export type InviteView = 'accept' | 'sign_in' | 'wrong_account' | Exclude<InviteState, 'open'>

export function inviteView(state: InviteState, userEmail: string | null, invitedEmail: string | null): InviteView {
  if (state !== 'open') return state
  if (!userEmail) return 'sign_in'
  if (invitedEmail && !emailsMatch(userEmail, invitedEmail)) return 'wrong_account'
  return 'accept'
}
