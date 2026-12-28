import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { flowColumns } from '../../utils'
import { board, limit, task } from '../../utils/__tests__/flow-board-fixtures'
import { FlowListView } from '../flow-list-view'

vi.mock('@/features/studio-panel', () => ({ useTaskDrag: () => undefined }))

const stages = board({
  stages: [
    { stage: 'plan', count: 0, limit: limit({ limit: 2 }), full: false },
    { stage: 'build', count: 1, limit: limit(), full: false },
    { stage: 'done', count: 0, limit: null, full: false },
  ],
})

describe('FlowListView', () => {
  it('should list each stage with tickets in it, its count against its limit, and leave out empty ones', () => {
    render(<FlowListView columns={flowColumns(stages, [task('a', 'build')])} onTaskClick={vi.fn()} />)

    expect(screen.getByText('Build')).toBeInTheDocument()
    expect(screen.getByText('1 of 4')).toBeInTheDocument()
    expect(screen.getByText('Ticket a')).toBeInTheDocument()
    expect(screen.queryByText('Plan')).not.toBeInTheDocument()
  })

  it('should open a ticket when its row is clicked', async () => {
    const onTaskClick = vi.fn()
    const { user } = render(
      <FlowListView columns={flowColumns(stages, [task('a', 'build')])} onTaskClick={onTaskClick} />,
    )

    await user.click(screen.getByText('Ticket a'))

    expect(onTaskClick).toHaveBeenCalledWith(expect.objectContaining({ id: 'a' }))
  })

  it('should say there are no tickets on an empty board', () => {
    render(<FlowListView columns={flowColumns(stages, [])} onTaskClick={vi.fn()} />)

    expect(screen.getByText('No tickets yet')).toBeInTheDocument()
  })
})
