import { describe, expect, it } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { Sprint } from '@blacksmith/api'
import { SprintHeader } from '../sprint-header'

function sprint(over: Partial<Sprint> = {}): Sprint {
  return {
    id: 's1',
    number: 1,
    name: 'Restaurants data path',
    goal: 'Make the Restaurants tab read from a real data path.',
    start_date: '2020-01-01',
    end_date: '2020-01-15',
    status: 'planned',
    is_overdue: false,
    focus_competency_slug: null,
    brief: '',
    task_counts: { total: 0, cancelled: 0, completed: 0 },
    ...over,
  } as unknown as Sprint
}

function renderHeader(over: Partial<Sprint> = {}) {
  return render(<SprintHeader sprint={sprint(over)} />)
}

describe('SprintHeader', () => {
  it('should name the sprint beside where it stands, its goal left to its brief', () => {
    renderHeader({ task_counts: { total: 4, cancelled: 0, completed: 0 } } as never)

    expect(screen.getByRole('heading', { name: 'Restaurants data path' })).toBeInTheDocument()
    expect(screen.getByText('4 tasks planned over 15 days')).toBeInTheDocument()
    expect(screen.getByText('S01')).toBeInTheDocument()
    expect(screen.queryByText(/read from a real data path/i)).not.toBeInTheDocument()
  })

  it('should not claim a planned sprint is on day one', () => {
    renderHeader({ status: 'planned' })

    expect(screen.getByText('Planned')).toBeInTheDocument()
    expect(screen.getByText('Not started · 15 days')).toBeInTheDocument()
    expect(screen.queryByText(/^Day /)).not.toBeInTheDocument()
  })

  it('should count days once the sprint is running', () => {
    renderHeader({ status: 'active', health: 'on_track' })

    expect(screen.getByText(/^Day \d+ of 15$/)).toBeInTheDocument()
    expect(screen.getByText('On track')).toBeInTheDocument()
  })

  it('should show the health the server gives a running sprint', () => {
    renderHeader({ status: 'active', health: 'at_risk' })

    expect(screen.getByText('At risk')).toBeInTheDocument()
    expect(screen.queryByText('On track')).not.toBeInTheDocument()
  })

  it('should never call a running sprint on track without a health', () => {
    renderHeader({ status: 'active', health: null })

    expect(screen.getByText('In progress')).toBeInTheDocument()
    expect(screen.queryByText('On track')).not.toBeInTheDocument()
  })
})
