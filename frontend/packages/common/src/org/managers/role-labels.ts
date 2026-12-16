import { ManagerRoleEnum } from '@blacksmith/api'
import type { BadgeIntent } from '@blacksmith/ui-kit'

export const ROLE_LABEL: Record<ManagerRoleEnum, string> = {
  owner: 'Owner',
  admin: 'Admin',
  instructor: 'Instructor',
  billing: 'Billing',
}

/** Badge tone per role — Owner stands out, the rest stay neutral. */
export const ROLE_INTENT: Record<ManagerRoleEnum, BadgeIntent> = {
  owner: 'primary',
  admin: 'neutral',
  instructor: 'neutral',
  billing: 'neutral',
}

/** The set of roles surfaced in the "Invite manager" select — ownership
 *  transfer isn't supported yet, so Owner isn't an option. */
export const ROLE_OPTIONS: { value: ManagerRoleEnum; label: string }[] = [
  { value: 'admin', label: 'Admin' },
  { value: 'instructor', label: 'Instructor' },
  { value: 'billing', label: 'Billing' },
]
