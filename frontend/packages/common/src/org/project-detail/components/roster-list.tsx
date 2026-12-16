import type { ReactNode } from 'react'
import { Flex, RecordList, Text } from '@blacksmith/ui-kit'
import type { RosterEntry } from '../utils'
import { RosterRow } from './roster-row'
import { SectionHeading } from './section-heading'

interface Props<Entry extends RosterEntry> {
  roster: Entry[]
  description?: string
  emptyText?: string
  /** Opens one person; without it, the rows only read. */
  onOpenDeveloper?: (id: string) => void
  /** What a person's row ends with. */
  renderEnd?: (entry: Entry) => ReactNode
}

const PAGE_SIZE = 10

/** The team, in the order given. */
export function RosterList<Entry extends RosterEntry>({
  roster,
  description = 'Everyone on the project.',
  emptyText = 'No developers yet. Members assigned to this project show up here.',
  onOpenDeveloper,
  renderEnd,
}: Props<Entry>) {
  return (
    <Flex direction="column" gap="md">
      <SectionHeading description={description} />
      <RecordList
        items={roster}
        pageSize={PAGE_SIZE}
        getItemKey={(entry) => entry.developer.id}
        renderItem={(entry) => (
          <RosterRow
            entry={entry}
            onOpen={onOpenDeveloper && (() => onOpenDeveloper(entry.developer.id))}
            end={renderEnd?.(entry)}
          />
        )}
        emptyState={
          <Text variant="muted" fontSize="13px" px="lg" py="lg">
            {emptyText}
          </Text>
        }
      />
    </Flex>
  )
}
