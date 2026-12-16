import { fixTabOf, type FixTab } from '@/features/security/utils'

/** What the Security tab lists: the project's threats to fix, fixed or muted, or the ones handed to this chat. */
export type SecurityTab = FixTab | 'chat'

export const asSecurityTab = (value: string): SecurityTab => (value === 'chat' ? 'chat' : fixTabOf(value))
