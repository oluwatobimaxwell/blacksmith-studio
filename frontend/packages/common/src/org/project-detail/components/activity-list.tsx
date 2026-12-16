import type { ReactNode } from 'react'
import { Flex, RecordList, Text } from '@blacksmith/ui-kit'
import type { DeveloperDailySummary } from '@blacksmith/api'
import type { ActivityEntry } from '../utils'
import { ActivityRow } from './activity-row'
import { SectionHeading } from './section-heading'

interface Props {
  activity: ActivityEntry[]
  onOpenStandup: (standup: DeveloperDailySummary) => void
  description?: string
  /** Controls beside the description. */
  actions?: ReactNode
  /** What an update's row ends with. */
  renderEnd?: (entry: ActivityEntry) => ReactNode
}

/** Updates shown before scrolling asks for more. */
const PAGE_SIZE = 8

/** The project's daily updates, newest first. */
export function ActivityList({
  activity,
  onOpenStandup,
  description = 'Daily updates from the team.',
  actions,
  renderEnd,
}: Props) {
  return (
    <Flex direction="column" gap="md">
      <SectionHeading description={description} actions={actions} />
      <RecordList
        items={activity}
        pageSize={PAGE_SIZE}
        paging="scroll"
        getItemKey={(entry) => entry.standup.id}
        renderItem={(entry) => (
          <ActivityRow entry={entry} onOpen={() => onOpenStandup(entry.standup)} end={renderEnd?.(entry)} />
        )}
        emptyState={
          <Text variant="muted" fontSize="13px" px="lg" py="lg">
            No updates yet. They land here as the overnight summaries run.
          </Text>
        }
      />
    </Flex>
  )
}
