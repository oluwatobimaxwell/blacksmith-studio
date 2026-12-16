import { HStack } from '@chakra-ui/react'
import { CalendarDays } from 'lucide-react'
import { formatLongDate } from '@blacksmith/common/utils'
import { ActionMenu, Avatar, DatePicker, Text } from '@blacksmith/ui-kit'
import type { DocBylineState } from '../hooks/use-doc-byline'
import { DocBylineChip } from './doc-byline-chip'

/** The line under a doc's title: its date and who it is by, each a chip that changes it. */
export function DocByline({ byline }: { byline: DocBylineState }) {
  const { by } = byline
  return (
    <HStack spacing="6px">
      <DatePicker
        value={byline.date}
        onChange={byline.setDate}
        allowClear={false}
        presets={[]}
        trigger={
          <DocBylineChip aria-label="Change the date" leading={<CalendarDays size={13} aria-hidden />}>
            {formatLongDate(byline.date)}
          </DocBylineChip>
        }
      />
      <Text variant="muted" fontSize="12.5px" aria-hidden>
        ·
      </Text>
      <ActionMenu
        placement="bottom-start"
        trigger={
          <DocBylineChip
            aria-label="Change who it is by"
            leading={<Avatar size="2xs" name={by?.name ?? ''} src={by?.avatar_url || undefined} />}
          >
            {by?.name ?? 'Nobody'}
          </DocBylineChip>
        }
        items={byline.people}
        listProps={{ minW: '220px' }}
      />
    </HStack>
  )
}
