import type { ReactNode } from 'react'
import { DescriptionList, Text } from '@blacksmith/ui-kit'
import type { DescriptionListItem } from '@blacksmith/ui-kit'
import type { CreditPurchase } from '@blacksmith/api'
import { purchaseStatusLabel } from './purchase-status-chip'

interface Props {
  purchase: CreditPurchase
}

/** The facts a receipt is kept for, one to a line. */
export function ReceiptDetails({ purchase }: Props) {
  const items: DescriptionListItem[] = [
    // First, because it is the one fact the row could never carry and
    // the one a buyer with both a personal and a team wallet needs:
    // which of them these credits went to.
    { label: 'Workspace', value: purchase.organization_name },
    { label: 'Status', value: purchaseStatusLabel(purchase.status) },
    { label: 'Paid with', value: purchase.provider_label },
  ]

  // Absent until the provider names the payment, which for one still
  // pending it has not. A row reading "—" would look like the
  // reference had gone missing rather than not been issued.
  if (purchase.payment_reference) {
    items.push({
      label: 'Payment reference',
      value: <Mono>{purchase.payment_reference}</Mono>,
    })
  }

  items.push({ label: 'Receipt ID', value: <Mono>{purchase.id}</Mono> })

  return <DescriptionList items={items} labelWidth="150px" divider />
}

/** Identifiers get the mono face and are allowed to break: they are
 *  copied out and quoted, not read as words. */
function Mono({ children }: { children: ReactNode }) {
  return (
    <Text as="span" fontFamily="mono" fontSize="12.5px" color="ink" sx={{ wordBreak: 'break-all' }}>
      {children}
    </Text>
  )
}
