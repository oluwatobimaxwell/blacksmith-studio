import { useMemo, useState, type ComponentProps, type ReactNode } from 'react'
import { Flex, type FlexProps } from '../../atoms/flex'
import { Skeleton } from '../../atoms/skeleton'
import { Table, TableCaption, TableContainer, Tbody, Td, Th, Thead, Tr, type TableProps } from '../../atoms/table'
import { Text } from '../../atoms/text'
import { Pagination } from '../pagination'

export interface DataTableColumn<T> {
  /** Stable column id — used as the React key and `data-column` hook. */
  id: string
  /** Header content. String or any ReactNode. */
  header: ReactNode
  /** Cell renderer. */
  cell: (row: T, rowIndex: number) => ReactNode
  /** Right-align numeric cells. */
  isNumeric?: boolean
  /** Fixed column width hint forwarded to `Th` and `Td`. */
  width?: string | number
  /** Extra props forwarded to the `<Th>` for this column. */
  thProps?: Omit<ComponentProps<typeof Th>, 'children' | 'isNumeric' | 'width'>
  /** Extra props forwarded to each `<Td>` in this column. */
  tdProps?: Omit<ComponentProps<typeof Td>, 'children' | 'isNumeric' | 'width'>
}

export interface DataTablePaginationConfig {
  /** Number of rows per page. */
  pageSize: number
  /** Initial page (1-based) when uncontrolled. Defaults to 1. */
  defaultPage?: number
  /** Controlled current page. When provided, the table is controlled
   *  and `onPageChange` should be supplied. */
  page?: number
  /** Page change callback — fires for both controlled and uncontrolled
   *  modes (so callers can sync URL state in uncontrolled mode too). */
  onPageChange?: (page: number) => void
  /** Server-side total. When set, the table assumes `data` is already
   *  the current page slice and does NOT re-slice it. Use this for
   *  server-paginated lists. Omit for client-side pagination. */
  total?: number
}

export interface DataTableProps<T> extends Omit<TableProps, 'children'> {
  columns: DataTableColumn<T>[]
  data: T[]
  /** Stable React key per row — falls back to the row index. */
  getRowKey?: (row: T, index: number) => string | number
  /** When provided, rows become clickable with a hover treatment. */
  onRowClick?: (row: T, index: number) => void
  /** Show skeleton rows in place of data. */
  isLoading?: boolean
  /** Number of skeleton rows to render while loading. Defaults to 5. */
  skeletonRows?: number
  /** Rendered when `data` is empty (after loading). Use the kit's
   *  `<EmptyState />` molecule for a consistent look. */
  emptyState?: ReactNode
  /** Optional caption rendered above the table. */
  caption?: ReactNode
  /** Pagination config. Omit to render every row with no pager. */
  pagination?: DataTablePaginationConfig
  /** Props forwarded to the outer column-flex wrapping the table +
   *  pagination footer. Use for borders, radii, etc. */
  containerProps?: FlexProps
}

/**
 * Header-and-data table with built-in loading, empty, and pagination
 * states. Compose with `<Card>` for a branded surface; the table
 * itself stays unopinionated about chrome.
 *
 * Pagination modes:
 *   - **Off:** omit `pagination`.
 *   - **Client-side:** `pagination={{ pageSize: 10 }}` — the table
 *     slices `data` for you.
 *   - **Server-side:** `pagination={{ pageSize, page, onPageChange,
 *     total }}` — pass the current page's slice as `data` and the
 *     full row count as `total`; the table renders only the pager.
 */
export function DataTable<T>({
  columns,
  data,
  getRowKey,
  onRowClick,
  isLoading = false,
  skeletonRows = 5,
  emptyState,
  caption,
  pagination,
  containerProps,
  size = 'sm',
  ...tableProps
}: DataTableProps<T>) {
  const [internalPage, setInternalPage] = useState(pagination?.defaultPage ?? 1)
  const isControlled = pagination?.page !== undefined
  const currentPage = pagination ? (isControlled ? pagination.page! : internalPage) : 1
  const isServerPaged = pagination?.total !== undefined

  const setPage = (next: number) => {
    if (!isControlled) setInternalPage(next)
    pagination?.onPageChange?.(next)
  }

  const visibleRows = useMemo(() => {
    if (!pagination || isServerPaged) return data
    const start = (currentPage - 1) * pagination.pageSize
    return data.slice(start, start + pagination.pageSize)
  }, [data, pagination, currentPage, isServerPaged])

  const totalRows = isServerPaged ? pagination!.total! : data.length
  const totalPages = pagination ? Math.max(1, Math.ceil(totalRows / pagination.pageSize)) : 1
  const showPager = !!pagination && !isLoading && totalPages > 1
  const showEmpty = !isLoading && data.length === 0

  return (
    <Flex direction="column" {...containerProps}>
      {showEmpty ? (
        (emptyState ?? null)
      ) : (
        <TableContainer>
          <Table size={size} {...tableProps}>
            {caption && <TableCaption placement="top">{caption}</TableCaption>}
            <Thead>
              <Tr>
                {columns.map((col) => (
                  <Th key={col.id} isNumeric={col.isNumeric} width={col.width} {...col.thProps}>
                    {col.header}
                  </Th>
                ))}
              </Tr>
            </Thead>
            <Tbody>
              {isLoading
                ? Array.from({ length: skeletonRows }).map((_, i) => (
                    <Tr key={`skeleton-${i}`}>
                      {columns.map((col) => (
                        <Td key={col.id} isNumeric={col.isNumeric} width={col.width}>
                          <Skeleton h="14px" w="80%" borderRadius="xs" />
                        </Td>
                      ))}
                    </Tr>
                  ))
                : visibleRows.map((row, i) => {
                    const rowKey = getRowKey ? getRowKey(row, i) : i
                    return (
                      <Tr
                        key={rowKey}
                        onClick={onRowClick ? () => onRowClick(row, i) : undefined}
                        cursor={onRowClick ? 'pointer' : undefined}
                        transition="background-color 0.12s ease"
                        _hover={onRowClick ? { bg: 'surface.canvas' } : undefined}
                      >
                        {columns.map((col) => (
                          <Td key={col.id} isNumeric={col.isNumeric} width={col.width} {...col.tdProps}>
                            {col.cell(row, i)}
                          </Td>
                        ))}
                      </Tr>
                    )
                  })}
            </Tbody>
          </Table>
        </TableContainer>
      )}

      {showPager && (
        <Flex
          align="center"
          justify="space-between"
          gap="md"
          px="md"
          py="sm"
          borderTop="1px solid"
          borderColor="border.subtle"
        >
          <Text as="span" fontSize="11.5px" fontFamily="mono" color="ink.faint">
            Page {currentPage} of {totalPages}
          </Text>
          <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
        </Flex>
      )}
    </Flex>
  )
}
