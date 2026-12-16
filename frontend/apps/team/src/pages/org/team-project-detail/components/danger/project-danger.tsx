import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Alert, Button, Text } from '@blacksmith/ui-kit'
import type { OrgWorkspaceProject } from '@blacksmith/api'
import { useProjectLifecycle } from '@/api/hooks/organizations'
import { useConfirmAction } from '../../../components/use-confirm-action'

interface Props {
  orgId: string
  project: OrgWorkspaceProject
  /** Where the reader goes once the project is gone. */
  onRemoved: () => void
}

/**
 * Retiring the project itself: archive it, take it back, or delete
 * it.
 *
 * Two different decisions, so they read as two. Archiving is
 * reversible and keeps everything; deleting is neither. Both are
 * asked about before they run, and the dialog says what each one
 * does rather than "are you sure".
 */
export function ProjectDanger({ orgId, project, onRemoved }: Props) {
  const lifecycle = useProjectLifecycle(orgId, project.id, { onRemoved })
  const confirm = useConfirmAction(lifecycle.isWorking)
  const isArchived = project.status === 'archived'

  const askToArchive = () =>
    confirm.ask({
      title: `Archive ${project.name}?`,
      description:
        'The board, the sprints and the growth record stay. It stops counting as work in progress, and you can restore it.',
      confirmLabel: 'Archive',
      run: lifecycle.archive,
    })

  const askToRestore = () =>
    confirm.ask({
      title: `Restore ${project.name}?`,
      description: 'It goes back to being active work.',
      confirmLabel: 'Restore',
      run: lifecycle.restore,
    })

  const askToDelete = () =>
    confirm.ask({
      title: `Delete ${project.name}?`,
      description: `${project.name} and everything on it go. This cannot be undone.`,
      confirmLabel: 'Delete',
      intent: 'danger',
      run: lifecycle.remove,
    })

  return (
    <Flex direction="column" gap="xl">
      <Section
        title={isArchived ? 'Restore this project' : 'Archive this project'}
        body={
          isArchived
            ? 'It goes back to being active work. Nothing was lost while it was away.'
            : 'The board, the sprints and the growth record stay. It stops counting as work in progress, and the team keeps its history.'
        }
        action={
          <Button
            variant="secondary"
            size="sm"
            onClick={isArchived ? askToRestore : askToArchive}
            isLoading={lifecycle.isWorking}
          >
            {isArchived ? 'Restore project' : 'Archive project'}
          </Button>
        }
      />

      <Section
        title="Delete this project"
        body="Everything goes: the sprints, the board, the daily updates and the growth record built on it. This cannot be undone."
        action={
          <Button variant="danger" size="sm" onClick={askToDelete} isLoading={lifecycle.isWorking}>
            Delete project
          </Button>
        }
      >
        {!isArchived && (
          <Alert intent="warning" title="It is still active">
            Archiving is the reversible one. Delete it only when nobody needs what it holds.
          </Alert>
        )}
      </Section>

      {confirm.modal}
    </Flex>
  )
}

function Section({
  title,
  body,
  action,
  children,
}: {
  title: string
  body: string
  action: ReactNode
  children?: ReactNode
}) {
  return (
    <Flex direction="column" gap="md">
      <Box>
        <Text fontSize="14px" fontWeight={600} color="ink">
          {title}
        </Text>
        <Text fontSize="13px" color="ink.muted" mt="4px" maxW="52ch">
          {body}
        </Text>
      </Box>
      {children}
      <Flex>{action}</Flex>
    </Flex>
  )
}
