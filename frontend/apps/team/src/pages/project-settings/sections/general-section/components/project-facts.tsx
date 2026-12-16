import { Badge, DescriptionList, Text } from '@blacksmith/ui-kit'
import { ProjectStatusEnum, type Project } from '@blacksmith/api'
import { STATUS_INTENT, STATUS_LABEL } from '@/pages/projects/types'
import { formatRelativeTime } from '@/shared/utils'

interface ProjectFactsProps {
  project: Project
}

/** Project-scoped facts — same for everyone on the project. Owner
 *  and members see identical values here. */
export function ProjectFacts({ project }: ProjectFactsProps) {
  const createdAbs = new Date(project.created_at).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  const createdRel = formatRelativeTime(project.created_at)
  const status = project.status ?? ProjectStatusEnum.ACTIVE

  return (
    <DescriptionList
      items={[
        {
          label: 'Status',
          value: (
            <Badge intent={STATUS_INTENT[status]} size="sm">
              {STATUS_LABEL[status]}
            </Badge>
          ),
        },
        {
          label: 'Created',
          value: (
            <Text fontSize="13px" color="ink">
              {createdAbs}
              {createdRel && (
                <Text as="span" color="ink.muted">
                  {' · '}
                  {createdRel}
                </Text>
              )}
            </Text>
          ),
        },
      ]}
    />
  )
}
