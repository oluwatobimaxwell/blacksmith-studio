import { RecordRow, Text } from '@blacksmith/ui-kit'
import type { CreditPurchase } from '@blacksmith/api'
import { formatLongDate, formatPriceCents } from '../utils/format'
import { PurchaseStatusChip } from './purchase-status-chip'

interface Props {
  purchase: CreditPurchase
  onOpen: () => void
}

/**
 * One purchase in the list: how many credits, when, and what it cost.
 *
 * A button, because there is a receipt behind it. The row shows the
 * three things somebody scanning for a payment is scanning for; who
 * took the money, what they debited, and the reference to quote are
 * in the receipt, where they are read one at a time rather than four
 * across.
 */
export function PurchaseRow({ purchase, onOpen }: Props) {
  const isRefunded = purchase.status === 'refunded'
  const credits = `${purchase.credits_added.toLocaleString()} credits`
  const when = formatLongDate(purchase.created_at)

  return (
    <RecordRow
      title={credits}
      titleAfter={<PurchaseStatusChip status={purchase.status} />}
      subtitle={when}
      onClick={onOpen}
      aria-label={`${credits}, ${when}`}
      end={
        <Text
          fontSize="14px"
          fontFamily="mono"
          color={isRefunded ? 'ink.muted' : 'ink'}
          fontWeight="500"
          textDecoration={isRefunded ? 'line-through' : undefined}
        >
          {formatPriceCents(purchase.amount_paid_cents)}
        </Text>
      }
    />
  )
}
