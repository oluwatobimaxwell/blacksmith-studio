import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { TaskBriefCard } from '../components/task-brief-card'

vi.mock('../hooks/use-brief-ticket', () => ({
  useBriefTicket: () => ({
    task: { id: 't4', status: 'in_progress', sprint: 'sp1' },
    href: '/studio/s1/tickets?ticket=t4',
  }),
}))

const brief = {
  code: 'S2-004',
  title: 'Get the test suites green',
  taskId: 't4',
  sprintId: 'sp1',
  description: 'Run both suites.',
}

describe('TaskBriefCard', () => {
  it('should show the handed-on ticket with where it stands now, opening it whole', () => {
    render(<TaskBriefCard brief={brief} />)

    expect(screen.getByText('Get the test suites green')).toBeInTheDocument()
    expect(screen.getByText('In progress')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open S2-004' })).toHaveAttribute('href', '/studio/s1/tickets?ticket=t4')
  })
})
