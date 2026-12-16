import type { RoleF07Enum } from '@blacksmith/api'

/** A role an invite can give, as the invite form offers it. */
export interface InviteRoleOption {
  value: RoleF07Enum
  label: string
}
