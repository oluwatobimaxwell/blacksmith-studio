import { Badge, RecordRow, Text, Tooltip } from '@blacksmith/ui-kit'
import type { FlowActionRun } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { LIFECYCLE_RUN_STATUS } from '@/shared/utils'
import { formatTaskDateTime, formatTaskRelative, lifecycleMoment } from '../../utils'

/** One thing a stage did for the ticket: what, when in its life, and how it went. An agent's run opens its chat. */
export function LifecycleRow({ run }: { run: FlowActionRun }) {
  const p = useBuildPath()
  const status = LIFECYCLE_RUN_STATUS[run.status]
  return (
    <RecordRow
      isOnPage
      title={run.summary}
      subtitle={
        <Tooltip label={formatTaskDateTime(run.created_at)} openDelay={300}>
          <Text as="span" variant="muted" fontSize="12px">
            {lifecycleMoment(run)} · {formatTaskRelative(run.created_at)}
            {run.message && ` · ${run.message}`}
          </Text>
        </Tooltip>
      }
      end={<Badge intent={status.intent}>{status.label}</Badge>}
      to={run.chat_id ? p.build(Path.ProjectStudioChat, { sessionId: run.chat_id }) : undefined}
    />
  )
}
