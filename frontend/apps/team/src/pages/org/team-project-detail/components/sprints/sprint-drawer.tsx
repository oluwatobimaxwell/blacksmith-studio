import { Box, Flex, SimpleGrid } from '@chakra-ui/react'
import { ExternalLink } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge, Button, DrawerPanel, Markdown, Skeleton, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import { useProjectSprint, useSprintLifecycle } from '@/api/hooks/organizations'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useConfirmAction } from '../../../components/use-confirm-action'

interface Props {
  orgId: string
  projectId: string
  /** `null` keeps the drawer closed; an id opens it on that sprint. */
  sprintId: string | null
  onClose: () => void
}

const LABEL = {
  planned: 'Planned',
  active: 'Running',
  completed: 'Completed',
  archived: 'Archived',
} as const

/**
 * One sprint, opened beside the list: what it was briefed to do, how
 * much of it landed, and the way through to its board.
 *
 * A drawer rather than a page, because the brief is something an
 * admin reads against the list — closing it puts them back where
 * they were, on the sprint after this one.
 *
 * Retiring a sprint lives here, on the sprint, rather than in a
 * danger page of its own: the decision is about this one, and this
 * is where somebody has just read what it holds. What the footer
 * offers is what the server will accept — a live or finished sprint
 * is archived first, so its trail survives being dropped.
 */
export function SprintDrawer({ orgId, projectId, sprintId, onClose }: Props) {
  const p = useBuildPath()
  const { sprint, isLoading, errorMessage } = useProjectSprint(orgId, projectId, sprintId)
  const lifecycle = useSprintLifecycle(orgId, projectId, {
    onRemoved: onClose,
  })
  const confirm = useConfirmAction(lifecycle.isWorking)

  const status = sprint?.status as keyof typeof LABEL | undefined
  const isArchived = status === 'archived'

  return (
    <DrawerPanel
      isOpen={Boolean(sprintId)}
      onClose={onClose}
      placement="right"
      size="md"
      eyebrow={sprint ? `Sprint ${sprint.number}` : 'Sprint'}
      title={sprint?.name ?? 'Sprint'}
      subtitle={sprint ? when(sprint) : undefined}
      titleEnd={status ? <Badge intent={status === 'active' ? 'success' : 'neutral'}>{LABEL[status]}</Badge> : null}
      footer={
        sprint && (
          <Flex align="center" justify="space-between" gap="md" wrap="wrap">
            <Button
              as={Link}
              to={p.build(Path.SprintDetail, {
                projectId,
                sprintId: sprint.id,
              })}
              variant="secondary"
              size="sm"
              rightIcon={<ExternalLink size={13} aria-hidden />}
            >
              Open the sprint board
            </Button>

            <Flex align="center" gap="sm">
              {isArchived ? (
                <>
                  <Button
                    variant="subtle"
                    size="sm"
                    onClick={() =>
                      confirm.ask({
                        title: `Reopen ${sprint.name}?`,
                        description:
                          'It comes back out of the archive — to planned if it never started, or live if it did.',
                        confirmLabel: 'Reopen',
                        run: () => lifecycle.reopen(sprint.id),
                      })
                    }
                    isDisabled={lifecycle.isWorking}
                  >
                    Reopen
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      confirm.ask({
                        title: `Delete ${sprint.name}?`,
                        description: `${sprint.name} and its ${sprint.tasks} ${sprint.tasks === 1 ? 'ticket' : 'tickets'} go with it. This cannot be undone.`,
                        confirmLabel: 'Delete',
                        intent: 'danger',
                        run: () => lifecycle.remove(sprint.id),
                      })
                    }
                    isDisabled={lifecycle.isWorking}
                  >
                    Delete
                  </Button>
                </>
              ) : (
                <Button
                  variant="subtle"
                  size="sm"
                  onClick={() =>
                    confirm.ask({
                      title: `Archive ${sprint.name}?`,
                      description: 'It keeps its board and its history, and can be reopened.',
                      confirmLabel: 'Archive',
                      run: () => lifecycle.archive(sprint.id),
                    })
                  }
                  isDisabled={lifecycle.isWorking}
                >
                  Archive
                </Button>
              )}
            </Flex>
          </Flex>
        )
      }
    >
      {errorMessage ? (
        <Text fontSize="13px" color="danger">
          {errorMessage}
        </Text>
      ) : isLoading || !sprint ? (
        <Flex direction="column" gap="md">
          <Skeleton h="64px" borderRadius="md" />
          <Skeleton h="180px" borderRadius="md" />
        </Flex>
      ) : (
        <Flex direction="column" gap="xl">
          <SimpleGrid columns={3} gap="lg">
            <Figure value={sprint.tasks} label="tickets" />
            <Figure value={sprint.tasks_done} label="done" />
            <Figure value={sprint.tasks_open} label="still open" />
          </SimpleGrid>

          {sprint.goal && (
            <Box>
              <Text variant="eyebrow" color="ink.muted">
                Goal
              </Text>
              <Text fontSize="13.5px" color="ink" mt="sm">
                {sprint.goal}
              </Text>
            </Box>
          )}

          <Box>
            <Text variant="eyebrow" color="ink.muted">
              Brief
            </Text>
            <Box mt="sm">
              {sprint.brief ? (
                <Markdown fontSize="13.5px">{sprint.brief}</Markdown>
              ) : (
                <Text fontSize="13px" color="ink.muted">
                  No brief was written for this sprint.
                </Text>
              )}
            </Box>
          </Box>
        </Flex>
      )}
      {confirm.modal}
    </DrawerPanel>
  )
}

function Figure({ value, label }: { value: number; label: string }) {
  return (
    <Box minW={0}>
      <Text fontFamily="mono" fontSize="20px" fontWeight="500" color="ink" lineHeight="1">
        {value.toLocaleString()}
      </Text>
      <Text fontSize="11px" color="ink.muted" mt="5px">
        {label}
      </Text>
    </Box>
  )
}

/** Running sprints are about now; the rest are about when. */
function when(sprint: { status: string; end_date: string; completed_at: string | null; start_date: string }): string {
  if (sprint.status === 'active') {
    return `Ends ${formatRelativeTime(sprint.end_date) || sprint.end_date}`
  }
  if (sprint.completed_at) {
    return `Completed ${formatRelativeTime(sprint.completed_at)}`
  }
  return `${sprint.start_date} – ${sprint.end_date}`
}
