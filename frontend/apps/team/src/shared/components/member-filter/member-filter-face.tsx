import { Users, UserRoundX } from 'lucide-react'
import { Avatar } from '@blacksmith/ui-kit'
import { MEMBER_UNASSIGNED, type MemberOption } from '../../utils/member-filter'
import { MemberFilterIcon } from './member-filter-icon'

/** Who the filter has picked, by their face, or by an icon for anyone or no one. */
export function MemberFilterFace({ current, selected }: { current: MemberOption | null; selected: string | null }) {
  if (current) return <Avatar size="xs" boxSize="20px" flexShrink={0} name={current.name} src={current.avatarUrl} />
  return <MemberFilterIcon icon={selected === MEMBER_UNASSIGNED ? UserRoundX : Users} />
}
