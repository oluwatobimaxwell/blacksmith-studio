/**
 * How a `RecordList` breaks a long list up.
 *
 * The component has two halves that are easy to confuse: it can
 * window rows it already holds, or render exactly the rows it was
 * handed and let the caller fetch. What is worth holding is that
 * passing `onPageChange` / `onLoadMore` switches it into the second
 * one, and that neither half can leave rows unreachable.
 */
import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import userEvent from '@testing-library/user-event'
import { RecordList } from './record-list'
import { RecordRow } from './record-row'

const rows = (count: number) => Array.from({ length: count }, (_, i) => `row ${i + 1}`)

const renderItem = (item: string) => <RecordRow title={item} />

describe('RecordList paging', () => {
  it('should show only a page of the rows it holds', () => {
    render(<RecordList items={rows(12)} renderItem={renderItem} pageSize={5} />)

    expect(screen.getByText('row 5')).toBeInTheDocument()
    expect(screen.queryByText('row 6')).not.toBeInTheDocument()
    expect(screen.getByText('1–5 of 12')).toBeInTheDocument()
  })

  it('should move to the page the reader picks', async () => {
    const user = userEvent.setup()
    render(<RecordList items={rows(12)} renderItem={renderItem} pageSize={5} />)

    await user.click(screen.getByRole('button', { name: '3' }))

    expect(screen.getByText('row 11')).toBeInTheDocument()
    expect(screen.queryByText('row 1')).not.toBeInTheDocument()
    expect(screen.getByText('11–12 of 12')).toBeInTheDocument()
  })

  it('should keep the reader on the last page that still exists', () => {
    const view = render(<RecordList items={rows(12)} renderItem={renderItem} pageSize={5} />)

    // Rows can disappear under a reader — a revoked invite, a filter.
    // Page 3 of 3 becoming page 3 of 1 must not render an empty list.
    view.rerender(<RecordList items={rows(3)} renderItem={renderItem} pageSize={5} />)

    expect(screen.getByText('row 1')).toBeInTheDocument()
  })

  it('should grow the list a page at a time when asked to', async () => {
    const user = userEvent.setup()
    render(<RecordList items={rows(12)} renderItem={renderItem} pageSize={5} paging="more" />)

    expect(screen.queryByText('row 6')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Load more' }))

    expect(screen.getByText('row 10')).toBeInTheDocument()
    expect(screen.queryByText('row 11')).not.toBeInTheDocument()
  })

  it('should stop offering more once every row is on screen', async () => {
    const user = userEvent.setup()
    render(<RecordList items={rows(8)} renderItem={renderItem} pageSize={5} paging="more" />)

    await user.click(screen.getByRole('button', { name: 'Load more' }))

    expect(screen.getByText('row 8')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()
  })

  it('should leave paging alone when the caller drives it', async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(
      <RecordList
        items={rows(3)}
        renderItem={renderItem}
        pageSize={3}
        page={2}
        pageCount={4}
        total={11}
        onPageChange={onPageChange}
      />,
    )

    // The three rows it was handed are page 2 of the caller's list,
    // not the first three of eleven.
    expect(screen.getByText('row 3')).toBeInTheDocument()
    expect(screen.getByText('4–6 of 11')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: '3' }))

    expect(onPageChange).toHaveBeenCalledWith(3)
  })

  it('should fall back to a button where scrolling cannot fetch', async () => {
    // No IntersectionObserver here (jsdom, older browsers), so
    // scrolling would never reach the rest of the list.
    const user = userEvent.setup()
    const onLoadMore = vi.fn()
    render(<RecordList items={rows(5)} renderItem={renderItem} paging="scroll" hasMore onLoadMore={onLoadMore} />)

    await user.click(screen.getByRole('button', { name: 'Load more' }))

    expect(onLoadMore).toHaveBeenCalled()
  })

  it('should show nothing to page through when everything fits', () => {
    render(<RecordList items={rows(4)} renderItem={renderItem} pageSize={10} />)

    expect(screen.queryByRole('button', { name: '1' })).not.toBeInTheDocument()
    expect(screen.getByText('row 4')).toBeInTheDocument()
  })

  it('should stand rows in while the first ones load', () => {
    const { container } = render(
      <RecordList
        items={[]}
        renderItem={renderItem}
        isLoading
        skeletonRows={4}
        emptyState={<span>nothing here</span>}
      />,
    )

    expect(container.querySelectorAll('.chakra-skeleton')).toHaveLength(8)
    expect(screen.queryByText('nothing here')).not.toBeInTheDocument()
  })

  it('should say when there is nothing, inside the same frame', () => {
    render(<RecordList items={[]} renderItem={renderItem} emptyState={<span>nothing here</span>} />)

    expect(screen.getByText('nothing here')).toBeInTheDocument()
    expect(getComputedStyle(screen.getByText('nothing here').parentElement!).overflow).toBe('hidden')
  })

  it('should leave the empty state unframed when asked', () => {
    render(<RecordList items={[]} renderItem={renderItem} emptyState={<span>nothing here</span>} frameEmpty={false} />)

    expect(screen.getByText('nothing here')).toBeInTheDocument()
    expect(getComputedStyle(screen.getByText('nothing here').parentElement!).overflow).not.toBe('hidden')
  })
})

describe('RecordList without a frame', () => {
  it('should still show its rows a page at a time', () => {
    render(<RecordList isFrameless items={rows(12)} renderItem={renderItem} pageSize={5} paging="more" />)

    expect(screen.getByText('row 5')).toBeInTheDocument()
    expect(screen.queryByText('row 6')).not.toBeInTheDocument()
  })
})

describe('RecordList on a page', () => {
  it('should draw rows with no chevron, linked the way the app asks', () => {
    const { container } = render(
      <RecordList
        items={['Sprint 7']}
        isOnPage
        renderItem={(item) => <RecordRow title={item} to="/sprints/s7" linkAs="button" isOnPage />}
      />,
    )

    expect(screen.getByRole('button', { name: 'Sprint 7' })).toHaveAttribute('to', '/sprints/s7')
    expect(container.querySelector('svg')).toBeNull()
  })
})
