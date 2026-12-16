import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { Sprint } from '@blacksmith/api'
import { SprintsTable } from '../sprints-table'
import { useSprintsTable } from '../../hooks/use-sprints-table'

vi.mock('../../hooks/use-sprints-table', () => ({ useSprintsTable: vi.fn() }))
vi.mock('../../hooks', async () => ({
  useSprintsTable: (await import('../../hooks/use-sprints-table')).useSprintsTable,
}))

const SPRINT = {
  id: 's-1',
  number: 3,
  name: 'Checkout',
  goal: 'Take payments end to end',
  status: 'active',
  is_overdue: false,
  start_date: '2026-11-24',
  end_date: '2026-12-05',
  members: [],
  task_counts: { total: 10, completed: 4, cancelled: 0, blocked: 2 },
} as unknown as Sprint

function show(over: object = {}) {
  const table = {
    tab: 'active',
    setTab: vi.fn(),
    counts: { active: 1, planned: 2, completed: 5, archived: 0 },
    sprints: [SPRINT],
    isLoading: false,
    agents: [],
    open: vi.fn(),
    ...over,
  }
  vi.mocked(useSprintsTable).mockReturnValue(table as never)
  render(<SprintsTable projectId="p1" />)
  return table
}

describe('SprintsTable', () => {
  it('should lay each sprint out with what it is, how far along and what blocks it, and open it from its row', async () => {
    const table = show()

    const row = within(screen.getAllByRole('row')[1]!)
    expect(row.getByText('Checkout')).toBeInTheDocument()
    expect(row.getByText('Take payments end to end')).toBeInTheDocument()
    expect(row.getByText('4/10')).toBeInTheDocument()
    expect(row.getByText('2')).toBeInTheDocument()
    await userEvent.click(screen.getByText('Checkout'))

    expect(table.open.mock.calls[0]?.[0]).toBe(SPRINT)
  })

  it('should switch stage from its tab, and say what a stage with none holds', async () => {
    const table = show({ tab: 'archived', sprints: [] })

    expect(screen.getByText('Sprints shelved before they finished show up here.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: /Upcoming/ }))

    expect(table.setTab).toHaveBeenCalledWith('planned')
  })
})
