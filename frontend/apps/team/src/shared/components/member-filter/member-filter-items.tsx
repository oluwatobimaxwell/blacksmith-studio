import { Check, Users, UserRoundX } from 'lucide-react'
import type { ReactElement } from 'react'
import { Avatar, type ActionMenuItem, type ActionMenuOption } from '@blacksmith/ui-kit'
import { MEMBER_ANYONE, MEMBER_UNASSIGNED, type MemberOption } from '../../utils/member-filter'
import { MemberFilterIcon } from './member-filter-icon'

interface Args {
  options: readonly MemberOption[]
  hasUnassigned: boolean
  selected: string | null
  onChange: (next: string | null) => void
}

/** The member filter's menu: anyone, then the people apart by a divider, then unassigned, the pick ticked. */
export function memberFilterItems({ options, hasUnassigned, selected, onChange }: Args): ActionMenuItem[] {
  const row = (key: string | null, label: string, icon: ReactElement): ActionMenuOption => ({
    icon,
    label,
    command: selected === key ? <Check size={14} aria-hidden /> : undefined,
    onClick: () => onChange(key),
  })
  return [
    row(MEMBER_ANYONE, 'Anyone', <MemberFilterIcon icon={Users} />),
    ...(options.length ? [{ divider: true as const }] : []),
    ...options.map((option) =>
      row(option.key, option.name, <Avatar size="xs" boxSize="18px" name={option.name} src={option.avatarUrl} />),
    ),
    ...(hasUnassigned
      ? [{ divider: true as const }, row(MEMBER_UNASSIGNED, 'Unassigned', <MemberFilterIcon icon={UserRoundX} />)]
      : []),
  ]
}
