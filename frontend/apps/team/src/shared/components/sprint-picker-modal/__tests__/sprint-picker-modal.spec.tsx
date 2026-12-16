import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { useProjectBacklog, useProjectSprints } from '@/api/hooks/sprints'
import { useCurrentProject } from '@/shared/hooks'
import { SprintPickerModal } from '../sprint-picker-modal'

vi.mock('@/shared/hooks', async (actual) => ({ ...(await actual<object>()), useCurrentProject: vi.fn() }))
vi.mock('@/api/hooks/sprints', async (actual) => ({
  ...(await actual<object>()),
  useProjectBacklog: vi.fn(),
  useProjectSprints: vi.fn(),
}))

const SPRINTS = [
  { id: 's-1', number: 1, name: 'Sprint 1', status: 'active' },
  { id: 's-2', number: 2, name: 'Sprint 2', status: 'planned' },
  { id: 's-0', number: 0, name: 'Old', status: 'completed' },
]

function open(props: Partial<Parameters<typeof SprintPickerModal>[0]> = {}) {
  const onPick = vi.fn()
  render(
    <SprintPickerModal
      isOpen
      onClose={vi.fn()}
      onPick={onPick}
      title="Where does it go?"
      confirmLabel="Put it there"
      {...props}
    />,
  )
  return onPick
}

describe('SprintPickerModal', () => {
  beforeEach(() => {
    vi.mocked(useCurrentProject).mockReturnValue({ projectId: 'p-1' } as never)
    vi.mocked(useProjectSprints).mockReturnValue({ data: { results: SPRINTS }, isLoading: false } as never)
    vi.mocked(useProjectBacklog).mockReturnValue({
      data: { id: 'b-1', number: 0, name: 'Backlog', status: 'planned', is_backlog: true },
      isLoading: false,
    } as never)
  })

  it('should offer the sprint running, those to come and the backlog, starting on the backlog when asked', async () => {
    const onPick = open({ defaultTo: 'backlog' })

    expect(screen.getByLabelText('Sprint')).toHaveValue('b-1')
    expect(screen.getAllByRole('option', { hidden: true }).map((option) => option.textContent)).toEqual([
      'Sprint 1 (running)',
      'Sprint 2',
      'Backlog',
    ])
    await userEvent.click(screen.getByRole('button', { name: 'Put it there' }))
    expect(onPick).toHaveBeenCalledWith({ id: 'b-1', label: 'Backlog' })
  })

  it('should start on the sprint running, leave out the one given and hand back the one picked', async () => {
    const onPick = open({ excludeSprintId: 's-2' })

    expect(screen.getByLabelText('Sprint')).toHaveValue('s-1')
    expect(screen.queryByRole('option', { name: 'Sprint 2', hidden: true })).toBeNull()
    await userEvent.selectOptions(screen.getByLabelText('Sprint'), 'b-1')
    await userEvent.click(screen.getByRole('button', { name: 'Put it there' }))
    expect(onPick).toHaveBeenCalledWith({ id: 'b-1', label: 'Backlog' })
  })

  it('should say why a pick was refused', () => {
    open({ error: 'That sprint is not on this project.' })

    expect(screen.getByText('That sprint is not on this project.')).toBeInTheDocument()
  })
})
