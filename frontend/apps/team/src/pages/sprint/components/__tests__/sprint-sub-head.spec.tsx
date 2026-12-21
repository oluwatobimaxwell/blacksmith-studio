import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { Sprint } from '@blacksmith/api'
import { SprintSubHead } from '../sprint-sub-head'
import type { SprintWorkspace } from '../../hooks'

const SPRINT = {
  id: 's1',
  number: 7,
  name: 'Invoices that pay themselves',
  start_date: '2020-01-01',
  end_date: '2020-01-15',
  status: 'planned',
  is_overdue: false,
  task_counts: { total: 4, cancelled: 0, completed: 1 },
} as unknown as Sprint

function workspace(view: 'tasks' | 'dashboard', setView = vi.fn()): SprintWorkspace {
  return {
    view,
    setView,
    layout: 'board',
    setLayout: vi.fn(),
    board: {
      tasks: [],
      currentUserId: null,
      isLoading: false,
      errorMessage: null,
      filter: 'all',
      setFilter: vi.fn(),
      counts: { all: 0, yours: 0, review: 0, blocked: 0 },
      assignee: null,
      setAssignee: vi.fn(),
      assigneeOptions: [],
      hasUnassigned: false,
    },
  } as unknown as SprintWorkspace
}

describe('SprintSubHead', () => {
  it('should name the sprint over its line, with Tasks and Dashboard as tabs', async () => {
    const setView = vi.fn()
    const { user } = render(<SprintSubHead sprint={SPRINT} ws={workspace('tasks', setView)} menu={null} />)

    expect(screen.getByRole('heading', { name: 'Invoices that pay themselves' })).toBeInTheDocument()
    expect(screen.getByText(/Sprint 7/)).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: /Tasks/ })).toHaveAttribute('aria-selected', 'true')
    await user.click(screen.getByRole('tab', { name: 'Dashboard' }))
    expect(setView).toHaveBeenCalledWith('dashboard')
  })
})
