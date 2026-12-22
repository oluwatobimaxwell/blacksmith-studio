import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { SprintBoard } from '../sprint-board'
import type { SprintBoardModel } from '../../hooks'

const loading: SprintBoardModel = {
  tasks: [],
  currentUserId: null,
  isLoading: true,
  errorMessage: null,
  filter: 'all',
  setFilter: vi.fn(),
  counts: { all: 0, yours: 0, review: 0, blocked: 0 },
  assignee: null,
  setAssignee: vi.fn(),
  assigneeOptions: [],
  hasUnassigned: false,
}

describe('SprintBoard', () => {
  it('should show the board taking shape while its tasks load, never an empty board', () => {
    render(<SprintBoard sprintId="s-1" board={loading} view="table" />)

    expect(screen.getByLabelText('Loading tasks')).toBeInTheDocument()
    expect(screen.queryByText(/no tasks/i)).not.toBeInTheDocument()
  })
})
