import { type ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { TaskActivityEvent } from '@blacksmith/api'
import { toSprintPhrase } from '@blacksmith/common/sprint-activity'
import { ActivityPriorityChip } from './activity-priority-chip'
import { ActivityStatusChip } from './activity-status-chip'

/**
 * What an entry says happened, as a sentence fragment.
 *
 * Never the actor and never the time: the row carries the face, the
 * name and the timestamp, so this picks up mid-sentence — "moved this
 * to In review".
 *
 * It used to return a tone and a glyph with the words, eighteen pairs
 * of them, drawn as a coloured ring at the head of each row. A list
 * of twenty entries then looked like twenty unrelated things, and the
 * ring still never said which agent was speaking. What the change was
 * lives in the words, where the status and priority chips carry it
 * with the colour they already have.
 */
export function describeAction(event: TaskActivityEvent): ReactNode {
  const { action, payload } = event
  const p = (payload ?? {}) as Record<string, unknown>

  switch (action) {
    case 'task_created':
      return <Plain>created this task</Plain>
    case 'tasks_drafted':
      return <Plain>drafted this task</Plain>
    case 'tasks_created':
      return <Plain>planned this task</Plain>
    case 'task_enriched':
      return <Plain>enriched the brief</Plain>
    case 'task_enrichment_failed':
      return <Plain>failed to enrich the brief</Plain>
    case 'task_status_changed': {
      const to = String(p.to ?? '')
      const from = String(p.from ?? '')
      return (
        <Sentence>
          <Plain>moved this to</Plain>
          <ActivityStatusChip status={to} />
          {from && (
            <Text as="span" fontSize="12.5px" color="ink.faint">
              from <ActivityStatusChip status={from} />
            </Text>
          )}
        </Sentence>
      )
    }
    case 'task_assigned':
      return <Plain>{p.cleared ? 'unassigned the task' : 'assigned the task'}</Plain>
    case 'task_updated':
      return describeTaskUpdated(p)
    case 'task_deleted':
      return <Plain>deleted the task</Plain>
    case 'task_carried_over':
      return <Plain>moved this {toSprintPhrase(payload)}</Plain>
    default:
      return <Plain>updated the task</Plain>
  }
}

/** An edit names what it touched. The order is the order a reader
 *  cares about: what the ticket says before what it is tagged. */
function describeTaskUpdated(p: Record<string, unknown>): ReactNode {
  const fields = Object.keys(p)

  if (fields.includes('description')) {
    return <Plain>edited the description</Plain>
  }
  if (fields.includes('title')) {
    return <Plain>renamed the task</Plain>
  }
  if (fields.includes('priority')) {
    return (
      <Sentence>
        <Plain>set priority to</Plain>
        <ActivityPriorityChip priority={String(p.priority ?? '')} />
      </Sentence>
    )
  }
  if (fields.includes('due_date')) {
    return <Plain>updated the due date</Plain>
  }
  if (fields.includes('github_branch')) {
    const branch = String(p.github_branch ?? '')
    return (
      <Sentence>
        <Plain>{branch ? 'set the branch to' : 'removed the branch'}</Plain>
        {branch && <Mono>{branch}</Mono>}
      </Sentence>
    )
  }
  if (fields.includes('github_pr_url') || fields.includes('github_pr_number')) {
    const number = p.github_pr_number
    return (
      <Sentence>
        <Plain>linked a pull request</Plain>
        {typeof number === 'number' && <Mono>#{number}</Mono>}
      </Sentence>
    )
  }
  return <Plain>updated the task</Plain>
}

function Plain({ children }: { children: ReactNode }) {
  return (
    <Text as="span" fontSize="13px" color="ink.subtle" lineHeight="1.45">
      {children}
    </Text>
  )
}

function Mono({ children }: { children: ReactNode }) {
  return (
    <Box
      as="code"
      px="sm"
      py="0"
      borderRadius="xs"
      bg="surface.subtle"
      color="ink"
      fontFamily="mono"
      fontSize="12px"
      lineHeight="1.3"
    >
      {children}
    </Box>
  )
}

function Sentence({ children }: { children: ReactNode }) {
  return (
    <Box as="span" display="inline-flex" alignItems="center" flexWrap="wrap" sx={{ gap: 'var(--chakra-space-xs)' }}>
      {children}
    </Box>
  )
}
