import { Flex, RecordRow, Text, Tooltip } from '@blacksmith/ui-kit'
import type { FlowActionRun, TaskActivityEvent } from '@blacksmith/api'
import { formatTaskDateTime, formatTaskRelative } from '../../utils'
import { ActivityActorAvatar, ActivityActorName } from './activity-actor'
import { ActivityRuns } from './activity-runs'
import { describeAction } from './describe-action'

interface ActivityRowProps {
  event: TaskActivityEvent
  /** On a Flow move: what the stage it entered or left ran, folded under it. */
  runs?: FlowActionRun[]
}

/**
 * One entry, as a sentence: who, what, and when.
 *
 * Every row leads with the same thing — whoever did it — so the
 * column reads as one list rather than a row of differently coloured
 * badges. It used to lead with a glyph chosen per action, eighteen of
 * them, which made a list of twenty entries look like twenty
 * unrelated things and still never said which agent was speaking.
 *
 * The kind of change is in the sentence, where the status and
 * priority chips carry it with the colour they already have.
 */
export function ActivityRow({ event, runs }: ActivityRowProps) {
  return (
    <RecordRow isOnPage>
      {/* Inside the children rather than the row's `start` slot: a row
          given children renders those alone, which is the contract —
          children replace the whole composition, leading slot and
          all. */}
      <Flex gap="md" align="flex-start" w="full" minW={0}>
        <ActivityActorAvatar actor={event.actor} />
        <Flex direction="column" gap="xs" flex={1} minW={0}>
          <Flex
            align="center"
            flexWrap="wrap"
            minW={0}
            sx={{
              rowGap: 'var(--chakra-space-2xs)',
              columnGap: 'var(--chakra-space-xs)',
            }}
          >
            <ActivityActorName actor={event.actor} />
            {describeAction(event)}
            <Tooltip label={formatTaskDateTime(event.created_at)} openDelay={300}>
              <Text as="span" fontSize="11.5px" color="ink.faint">
                {formatTaskRelative(event.created_at)}
              </Text>
            </Tooltip>
          </Flex>
          {runs && <ActivityRuns runs={runs} />}
        </Flex>
      </Flex>
    </RecordRow>
  )
}
