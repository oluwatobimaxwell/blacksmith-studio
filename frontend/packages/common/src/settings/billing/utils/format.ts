import { format, isValid, parseISO } from 'date-fns'
import { CATALOG_CURRENCY, formatMajorMoney } from '@blacksmith/common/money'

export { formatLongDate } from '@blacksmith/common/utils'
export { formatPriceCents } from '@blacksmith/common/billing'

/**
 * ISO date → "Aug 14, 2026 at 2:04 PM". For a receipt, where the
 * time of day is part of matching a line on a card statement.
 * Returns '' for null inputs, as `formatLongDate` does.
 */
export function formatLongDateTime(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = parseISO(iso)
  if (!isValid(date)) return ''
  return format(date, "MMM d, yyyy 'at' h:mm a")
}

/**
 * ISO date → "Aug 14 at 2:04 PM". For a ledger row inside a range the
 * reader picked, where the year is already settled and the time of
 * day is what separates one call from the next.
 */
export function formatShortDateTime(iso: string | null | undefined): string {
  if (!iso) return ''
  const date = parseISO(iso)
  if (!isValid(date)) return ''
  return format(date, "MMM d 'at' h:mm a")
}

/**
 * What one credit cost on a purchase → "$0.005".
 *
 * Sub-cent by design, so it is written to four places, not the cent:
 * half a cent rounds to a whole one there and the receipt would
 * quote a rate ten times what was charged. Returns '' when there is
 * no rate to show rather than "$0".
 */
export function formatCreditRate(amountPaidCents: number, credits: number): string {
  if (credits <= 0 || amountPaidCents <= 0) return ''
  return formatMajorMoney(amountPaidCents / 100 / credits, CATALOG_CURRENCY, { min: 2, max: 4 })
}
