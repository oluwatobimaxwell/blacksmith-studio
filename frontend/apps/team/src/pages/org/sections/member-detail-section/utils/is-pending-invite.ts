import type { Enrollment } from '@blacksmith/api'

/** They were invited and have not accepted, so their projects wait on the invite rather than being theirs yet. */
export function isPendingInvite(member: Enrollment | null): boolean {
  return member?.status === 'invited'
}
