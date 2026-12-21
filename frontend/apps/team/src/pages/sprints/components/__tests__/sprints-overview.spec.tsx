import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { Sprint, StudioDraftRow } from '@blacksmith/api'
import { useSprintsByStage } from '../../hooks/use-sprints-by-stage'
import { SprintsOverview } from '../sprints-overview'

vi.mock('../../hooks/use-sprints-by-stage', () => ({ useSprintsByStage: vi.fn() }))
vi.mock('@/shared/hooks', async (original) => ({
  ...(await original<typeof import('@/shared/hooks')>()),
  useCurrentProject: () => ({ projectId: 'p-1', project: { id: 'p-1', can_manage_sprints: true } }),
}))

const sprint = (over: Partial<Sprint>) =>
  ({
    id: 's-7',
    number: 7,
    name: 'Checkout',
    status: 'active',
    health: 'at_risk',
    is_overdue: false,
    start_date: '2026-11-24',
    end_date: '2026-12-05',
    members: [],
    task_counts: { total: 10, completed: 4, cancelled: 0, blocked: 2 },
    ...over,
  }) as unknown as Sprint

const DRAFT = { id: 'd-8', number: 8, name: '', task_count: 1 } as StudioDraftRow

function show(over: object = {}) {
  vi.mocked(useSprintsByStage).mockReturnValue({
    drafts: [],
    active: [],
    planned: [],
    completed: [],
    archived: [],
    isLoading: false,
    ...over,
  })
  return render(<SprintsOverview />)
}

describe('SprintsOverview', () => {
  beforeEach(() => vi.clearAllMocks())

  it('should list each sprint under where it stands, linked to its page, and a draft to its plan', () => {
    show({ active: [sprint({})], drafts: [DRAFT] })

    const row = screen.getByRole('link', { name: /Checkout/ })
    expect(row).toHaveAttribute('href', expect.stringContaining('/sprints/s-7'))
    expect(row).toHaveTextContent('4 of 10 done · 2 blocked')
    expect(row).toHaveTextContent('At risk')
    expect(screen.getByRole('link', { name: /Untitled sprint.*1 task/ })).toHaveAttribute(
      'href',
      expect.stringContaining('/sprint-studio/d-8'),
    )
    expect(screen.queryByRole('button', { name: /Upcoming/ })).not.toBeInTheDocument()
  })

  it('should fold what is over under what is not, and open it when asked', async () => {
    const { user } = show({
      active: [sprint({})],
      completed: [sprint({ id: 's-6', name: 'Forecast', status: 'completed' })],
    })

    const completed = screen.getByRole('button', { name: /Completed/ })
    expect(completed).toHaveAttribute('aria-expanded', 'false')
    await user.click(completed)

    expect(completed).toHaveAttribute('aria-expanded', 'true')
  })

  it('should open what is over when it is all there is', () => {
    show({ completed: [sprint({ status: 'completed' })] })

    expect(screen.getByRole('button', { name: /Completed/ })).toHaveAttribute('aria-expanded', 'true')
  })

  it('should offer the first sprint only once it knows there is none', () => {
    const { unmount } = show({ isLoading: true })
    expect(screen.queryByText('No sprints yet')).not.toBeInTheDocument()
    unmount()

    show()
    expect(screen.getByText('No sprints yet')).toBeInTheDocument()
  })
})
