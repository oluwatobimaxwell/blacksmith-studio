import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { useProjectBacklog } from '@/api/hooks/sprints'
import { useCurrentProject } from '@/shared/hooks'
import BacklogPage from '../backlog'

vi.mock('@/shared/hooks', async (actual) => ({ ...(await actual<object>()), useCurrentProject: vi.fn() }))
vi.mock('@/api/hooks/sprints', async (actual) => ({ ...(await actual<object>()), useProjectBacklog: vi.fn() }))
vi.mock('@/pages/sprint', () => ({
  SprintBoard: ({ sprintId, view }: { sprintId: string; view: string }) => (
    <p>
      Board of {sprintId} as {view}
    </p>
  ),
  BoardSkeleton: () => <p>Loading tasks</p>,
  BoardControls: () => <p>Filters</p>,
  useBoardLayout: () => ({ layout: 'kanban', setLayout: vi.fn() }),
  BOARD_LAYOUTS: [],
  useSprintBoard: () => ({}),
}))

const navigate = vi.fn()
vi.mock('react-router-dom', async (actual) => ({ ...(await actual<object>()), useNavigate: () => navigate }))

function openAs({ canPlan }: { canPlan: boolean }) {
  vi.mocked(useCurrentProject).mockReturnValue({
    workspaceId: 'w1',
    projectId: 'p1',
    project: { id: 'p1', can_manage_sprints: canPlan },
  } as never)
  vi.mocked(useProjectBacklog).mockReturnValue({
    data: { id: 'b1', is_backlog: true },
    isLoading: false,
    errorMessage: null,
  } as never)
  render(<BacklogPage />, { routerEntries: ['/w1/projects/p1/backlog'] })
}

describe('BacklogPage', () => {
  it("should list the backlog's tasks and let whoever plans the sprints add one there", async () => {
    openAs({ canPlan: true })

    expect(screen.getByText('Board of b1 as kanban')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'New task' }))
    expect(navigate).toHaveBeenCalledWith(expect.stringMatching(/\/sprints\/b1\/tasks\/new$/))
  })

  it('should not offer adding one to anyone else', () => {
    openAs({ canPlan: false })

    expect(screen.queryByRole('button', { name: 'New task' })).not.toBeInTheDocument()
  })
})
