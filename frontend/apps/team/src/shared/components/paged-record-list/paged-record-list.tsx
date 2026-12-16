import type { Key, ReactNode } from 'react'
import { PageEmpty } from '@blacksmith/common/page-empty'
import { Alert, RecordList } from '@blacksmith/ui-kit'

interface Props<T> {
  items: T[]
  getItemKey: (item: T) => Key
  renderItem: (item: T) => ReactNode
  isLoading: boolean
  /** Said in place of the list when it failed to load. */
  errorMessage: string | null
  errorTitle: string
  page: number
  pageCount: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
  empty: { icon: ReactNode; title: string; description: string; action?: ReactNode }
}

/** A server-paginated list of rows with its pager, what it says when empty, and why it failed when it did. */
export function PagedRecordList<T>({
  items,
  getItemKey,
  renderItem,
  isLoading,
  errorMessage,
  errorTitle,
  page,
  pageCount,
  pageSize,
  total,
  onPageChange,
  empty,
}: Props<T>) {
  if (errorMessage) {
    return (
      <Alert intent="danger" title={errorTitle}>
        {errorMessage}
      </Alert>
    )
  }
  return (
    <RecordList
      items={items}
      isLoading={isLoading}
      page={page}
      pageCount={pageCount}
      pageSize={pageSize}
      total={total}
      onPageChange={onPageChange}
      getItemKey={getItemKey}
      renderItem={renderItem}
      emptyState={<PageEmpty isFramed {...empty} />}
    />
  )
}
