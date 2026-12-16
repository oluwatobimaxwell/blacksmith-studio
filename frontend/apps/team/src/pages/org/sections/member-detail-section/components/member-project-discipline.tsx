import type { MemberProject } from '@blacksmith/api'
import { Text } from '@blacksmith/ui-kit'
import { DisciplineMenu } from '@/shared/components/discipline-menu'
import type { MemberProjectDisciplines } from '../hooks/use-member-project-disciplines'

interface Props {
  project: MemberProject
  disciplines: MemberProjectDisciplines
}

/** Their discipline on one project: a menu to change it, or plain where they are on it only as its creator. */
export function MemberProjectDiscipline({ project, disciplines }: Props) {
  const label = disciplines.labelOf(project)
  if (!project.membership_id) {
    return (
      <Text variant="muted" fontSize="xs">
        {label}
      </Text>
    )
  }
  return (
    <DisciplineMenu
      label={label}
      disciplines={disciplines.offered}
      value={project.discipline}
      onPick={(discipline) => disciplines.pick(project, discipline)}
      isChanging={disciplines.isChanging}
      ariaLabel={`Discipline on ${project.project_name}: ${label}`}
    />
  )
}
