import { ChevronDown, Code2, LayoutGrid, Plus, Server, Users } from 'lucide-react'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { ActionMenu, Button } from '@blacksmith/ui-kit'
import { useProjectStart } from '../hooks'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import { ArtifactsIcon } from '@/features/docs/utils'

/** A project nothing has been started on: one empty state in place of every section, like the Sprints page's, its button
 *  opening the first things to do. */
export function ProjectEmpty() {
  const start = useProjectStart()
  return (
    <PageEmpty
      icon={<LayoutGrid />}
      title="Nothing here yet"
      description={`Plan a sprint, add the ${ARTIFACT_WORDS.docs} the team works from, or add an environment to deploy to. This page fills in as the project takes shape.`}
      action={
        <ActionMenu
          placement="bottom"
          trigger={
            <Button
              variant="primary"
              leftIcon={<Plus size={16} aria-hidden />}
              rightIcon={<ChevronDown size={14} aria-hidden />}
              isLoading={start.isStarting}
            >
              Get started
            </Button>
          }
          items={[
            ...(start.canPlanSprints
              ? [
                  {
                    label: 'Plan the first sprint',
                    icon: <LayoutGrid size={13} aria-hidden />,
                    onClick: start.planSprint,
                  },
                ]
              : []),
            {
              label: `Add ${ARTIFACT_WORDS.docs}`,
              icon: <ArtifactsIcon size={13} aria-hidden />,
              onClick: start.openDocs,
            },
            {
              label: 'Add an environment',
              icon: <Server size={13} aria-hidden />,
              onClick: start.openInfrastructures,
            },
            {
              label: 'Open the code studio',
              icon: <Code2 size={13} aria-hidden />,
              onClick: start.openCode,
            },
            {
              label: 'Invite teammates',
              icon: <Users size={13} aria-hidden />,
              onClick: start.openTeam,
            },
          ]}
        />
      }
    />
  )
}
