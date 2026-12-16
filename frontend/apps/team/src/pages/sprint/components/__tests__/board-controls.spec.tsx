import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { BoardFilters } from '../board-filters'
import type { BoardFilterCounts } from '../../hooks'

function filterCounts(over: Partial<BoardFilterCounts> = {}): BoardFilterCounts {
  return { all: 6, yours: 0, review: 0, blocked: 0, ...over }
}

describe('BoardFilters', () => {
  it('should not offer filters that would select nothing', () => {
    render(<BoardFilters active="all" counts={filterCounts()} onChange={vi.fn()} />)

    expect(screen.getByText(/all/i)).toBeInTheDocument()
    expect(screen.queryByText(/needs review/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/blocked/i)).not.toBeInTheDocument()
  })

  it('should offer a filter once the board earns it', () => {
    render(<BoardFilters active="all" counts={filterCounts({ blocked: 2 })} onChange={vi.fn()} />)

    expect(screen.getByText(/blocked/i)).toBeInTheDocument()
  })

  it('should keep the active filter even when it empties out', () => {
    // Otherwise clearing the last blocked task pulls the selection off
    // screen and leaves the board filtered by a missing control.
    render(<BoardFilters active="blocked" counts={filterCounts({ blocked: 0 })} onChange={vi.fn()} />)

    expect(screen.getByText(/blocked/i)).toBeInTheDocument()
  })

  it('should carry the count beside each filter', () => {
    render(<BoardFilters active="all" counts={filterCounts({ all: 6, blocked: 2 })} onChange={vi.fn()} />)

    expect(screen.getByText('6')).toBeInTheDocument()
    expect(screen.getByText('2')).toBeInTheDocument()
  })

  it('should mark the active filter for assistive tech, not colour alone', () => {
    render(<BoardFilters active="blocked" counts={filterCounts({ blocked: 2 })} onChange={vi.fn()} />)

    const blocked = screen.getByRole('button', { name: /blocked/i })
    expect(blocked).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: /all/i })).toHaveAttribute('aria-pressed', 'false')
  })

  it('should select a filter on click', async () => {
    const onChange = vi.fn()
    const { user } = render(<BoardFilters active="all" counts={filterCounts({ blocked: 2 })} onChange={onChange} />)

    await user.click(screen.getByRole('button', { name: /blocked/i }))

    expect(onChange).toHaveBeenCalledWith('blocked')
  })
})
