import type { NotificationReceipt } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { NotificationDay } from '../utils'
import { NotificationItem } from './notification-item'

interface Props {
  day: NotificationDay
  onSetRead: (receipt: NotificationReceipt, read: boolean) => void
}

/** The notifications of one day, under its name. */
export function NotificationDayGroup({ day, onSetRead }: Props) {
  return (
    <Flex as="section" aria-label={day.label} direction="column" gap="2px">
      <Text variant="eyebrow" px="sm" pb="xs">
        {day.label}
      </Text>
      {day.receipts.map((receipt) => (
        <NotificationItem key={receipt.id} receipt={receipt} onSetRead={onSetRead} />
      ))}
    </Flex>
  )
}
