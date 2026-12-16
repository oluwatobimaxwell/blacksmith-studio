import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { NewSprintButton } from '../new-sprint-button'

const state = vi.hoisted(() => ({ canManageSprints: true }))

vi.mock('@/shared/hooks', () => ({
  useCurrentProject: () => ({ projectId: 'p-1', project: { id: 'p-1', can_manage_sprints: state.canManageSprints } }),
}))

vi.mock('../use-new-sprint', () => ({
  useNewSprint: () => ({ start: vi.fn(), isStarting: false }),
}))

describe('NewSprintButton', () => {
  it('should offer a new sprint to somebody who can manage sprints', () => {
    state.canManageSprints = true
    render(<NewSprintButton />)

    expect(screen.getByRole('button', { name: 'New' })).toBeInTheDocument()
  })

  it('should not offer one to somebody who cannot', () => {
    state.canManageSprints = false
    render(<NewSprintButton />)

    expect(screen.queryByRole('button', { name: 'New' })).not.toBeInTheDocument()
  })
})
