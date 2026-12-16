import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import { SprintBoard } from '../sprint-board'
import { useSprintBoardData } from '../../hooks/use-sprint-board-data'

vi.mock('../../hooks/use-sprint-board-data', () => ({ useSprintBoardData: vi.fn() }))

describe('SprintBoard', () => {
  it('should show the board taking shape while its tasks load, never an empty board', () => {
    vi.mocked(useSprintBoardData).mockReturnValue({
      tasks: [],
      currentUserId: null,
      isLoading: true,
      errorMessage: null,
    })

    render(<SprintBoard sprintId="s-1" view="table" />)

    expect(screen.getByLabelText('Loading tasks')).toBeInTheDocument()
    expect(screen.queryByText(/no tasks/i)).not.toBeInTheDocument()
  })
})
