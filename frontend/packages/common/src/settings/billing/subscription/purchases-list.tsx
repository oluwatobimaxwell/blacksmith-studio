import { useState } from 'react'
import { Receipt } from 'lucide-react'
import { EmptyState, RecordList } from '@blacksmith/ui-kit'
import type { CreditPurchase } from '@blacksmith/api'
import { PurchaseReceiptDialog } from './purchase-receipt-dialog'
import { PurchaseRow } from './purchase-row'

interface PurchasesListProps {
  purchases: CreditPurchase[]
  /** Every purchase behind the list, not just this page. */
  total: number
  page: number
  pageSize: number
  onPageChange: (page: number) => void
  isLoading?: boolean
}

/** One page of credit purchases, newest first, each one a way into
 *  its receipt. */
export function PurchasesList({
  purchases,
  total,
  page,
  pageSize,
  onPageChange,
  isLoading = false,
}: PurchasesListProps) {
  const [open, setOpen] = useState<CreditPurchase | null>(null)

  return (
    <>
      <RecordList
        items={purchases}
        isLoading={isLoading}
        page={page}
        pageSize={pageSize}
        pageCount={Math.max(1, Math.ceil(total / pageSize))}
        total={total}
        onPageChange={onPageChange}
        getItemKey={(purchase) => purchase.id}
        renderItem={(purchase) => <PurchaseRow purchase={purchase} onOpen={() => setOpen(purchase)} />}
        emptyState={
          <EmptyState
            icon={<Receipt size={24} strokeWidth={1.5} />}
            title="No purchases yet"
            description="Credits you buy show up here, each with its receipt."
          />
        }
      />
      <PurchaseReceiptDialog purchase={open} onClose={() => setOpen(null)} />
    </>
  )
}
