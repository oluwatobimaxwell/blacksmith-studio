import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { Pagination } from './pagination'

describe('Pagination', () => {
  it('should render every page number when total is small', () => {
    render(<Pagination currentPage={1} totalPages={5} onPageChange={vi.fn()} />)
    for (let i = 1; i <= 5; i++) {
      expect(screen.getByRole('button', { name: String(i) })).toBeInTheDocument()
    }
  })

  it('should mark the current page with aria-current="page"', () => {
    render(<Pagination currentPage={3} totalPages={5} onPageChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: '3' })).toHaveAttribute('aria-current', 'page')
  })

  it('should fire onPageChange with the clicked number', async () => {
    const onPageChange = vi.fn()
    const { user } = render(<Pagination currentPage={1} totalPages={5} onPageChange={onPageChange} />)
    await user.click(screen.getByRole('button', { name: '4' }))
    expect(onPageChange).toHaveBeenCalledWith(4)
  })

  it('should disable Previous on the first page and Next on the last', () => {
    const { rerender } = render(<Pagination currentPage={1} totalPages={5} onPageChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Next page' })).not.toBeDisabled()

    rerender(<Pagination currentPage={5} totalPages={5} onPageChange={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'Next page' })).toBeDisabled()
  })

  it('should render ellipses when there are many pages', () => {
    render(<Pagination currentPage={10} totalPages={20} onPageChange={vi.fn()} />)
    // Two ellipses appear in middle-ranges
    expect(screen.getAllByText('…')).toHaveLength(2)
  })

  it('should match snapshot', () => {
    const { container } = render(<Pagination currentPage={1} totalPages={5} onPageChange={vi.fn()} />)
    expect(container.firstChild).toMatchSnapshot()
  })
})
