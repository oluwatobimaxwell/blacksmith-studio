import type { MemberDiscipline, ProjectMembership } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { DisciplineMenu } from '@/shared/components/discipline-menu'

interface Props {
  member: ProjectMembership
  disciplines: readonly MemberDiscipline[]
  canManage: boolean
  isChanging: boolean
  onChange: (membershipId: string, discipline: string) => void
}

/** A member's discipline on the roster: plain for most, a menu to change it for whoever manages the project. */
export function MemberDisciplineControl({ member, disciplines, canManage, isChanging, onChange }: Props) {
  const label = member.discipline_label || 'No discipline yet'
  if (!canManage) {
    return (
      <Text variant="muted" fontSize="xs">
        {label}
      </Text>
    )
  }
  return (
    <DisciplineMenu
      label={label}
      disciplines={disciplines}
      value={member.discipline}
      onPick={(discipline) => onChange(member.id, discipline)}
      isChanging={isChanging}
      ariaLabel={`Discipline of ${member.user.name}: ${label}`}
    />
  )
}
