import type { BadgeIntent } from '@blacksmith/ui-kit'
import type { MemberState } from './describe-member'

export const MEMBER_STATE_INTENT: Record<MemberState, BadgeIntent> = {
  invited: 'warning',
  never: 'warning',
  quiet: 'neutral',
  working: 'success',
}

export const MEMBER_STATE_LABEL: Record<MemberState, string> = {
  invited: 'Invited',
  never: 'Not started',
  quiet: 'Quiet',
  working: 'Working',
}
