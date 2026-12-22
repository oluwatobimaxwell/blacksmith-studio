import { Button, Flex, Text } from '@blacksmith/ui-kit'
import { formatRelativeTime } from '@blacksmith/common'
import type { SinceItem } from '../../../utils'
import { SinceChip } from '../../since-last-look/since-chip'

interface Props {
  items: SinceItem[]
  seenAt: string
  onMarkSeen: () => void
}

/** What changed while the reader was away, at the top of the rail until they mark it seen: when they last looked, then
 *  each change as a link. */
export function LiveSince({ items, seenAt, onMarkSeen }: Props) {
  return (
    <Flex direction="column" gap="xs" pb="sm" role="status">
      <Flex align="center" gap="sm">
        <Text as="span" fontSize="12px" color="ink.faint" flex={1}>
          Since you looked, {formatRelativeTime(seenAt)}
        </Text>
        <Button variant="ghost" size="xs" onClick={onMarkSeen}>
          Mark as seen
        </Button>
      </Flex>
      {items.map((item) => (
        <SinceChip key={item.key} item={item} />
      ))}
    </Flex>
  )
}
