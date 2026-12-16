import { useState } from 'react'
import pluralize from 'pluralize'
import { DrawerPanel } from '@blacksmith/ui-kit'
import { useCreditPurchases } from '@blacksmith/common/queries/billing'
import { PurchasesList } from './purchases-list'

interface PurchaseHistoryDrawerProps {
  isOpen: boolean
  onClose: () => void
  orgId: string | undefined
}

const PAGE_SIZE = 10

/**
 * The receipts, fetched when the drawer is opened rather than with
 * the page behind it — the page only ever needed to say how many
 * there are.
 */
export function PurchaseHistoryDrawer({ isOpen, onClose, orgId }: PurchaseHistoryDrawerProps) {
  const [page, setPage] = useState(1)
  const query = useCreditPurchases(orgId, {
    page,
    pageSize: PAGE_SIZE,
    enabled: isOpen,
  })

  const purchases = query.data?.results ?? []
  const count = query.data?.count ?? 0

  return (
    <DrawerPanel
      isOpen={isOpen}
      onClose={onClose}
      title="Purchase history"
      subtitle={
        count === 0 ? undefined : `Receipts for the credits you've bought outright. ${pluralize('entry', count, true)}.`
      }
    >
      <PurchasesList
        purchases={purchases}
        total={count}
        page={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        isLoading={query.isLoading}
      />
    </DrawerPanel>
  )
}
