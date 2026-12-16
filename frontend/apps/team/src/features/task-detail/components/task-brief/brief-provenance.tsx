import { Box } from '@chakra-ui/react'
import { Text, Tooltip } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { formatTaskDateTime, formatTaskRelative } from '../../utils'

interface BriefProvenanceProps {
  task: Task
}

/**
 * Who wrote the ticket, and when — at the foot of the ticket.
 *
 * It is a byline, and a byline belongs to the thing it signs. In the
 * rail it sat under the sprint and the due date as though it were
 * another property of the task; here it closes the brief, which is
 * what it is actually about.
 *
 * `created_by` rather than `created_by_user_brief`: most tickets here
 * are written by an agent acting for somebody, and the legacy field
 * only ever held the somebody — so a sprint the planner drafted was
 * signed by the apprentice who came to read it.
 */
export function BriefProvenance({ task }: BriefProvenanceProps) {
  const author = task.created_by

  return (
    <Text as="p" fontSize="11.5px" color="ink.faint" lineHeight="1.55">
      {author?.name ? `Written by ${[author.name, author.role].filter(Boolean).join(' · ')}` : 'Written by the system'}
      {task.created_at && (
        <>
          {' · '}
          <Tooltip label={formatTaskDateTime(task.created_at)} openDelay={300}>
            <Box as="span" cursor="help">
              {formatTaskRelative(task.created_at)}
            </Box>
          </Tooltip>
        </>
      )}
    </Text>
  )
}
