import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { sessionTarget } from '@/api/hooks/chat'
import { BaseBranchPicker } from '../components/base-branch-picker'

const choose = vi.fn()
vi.mock('@/api/hooks/projects', () => ({
  useProjectBranches: () => ({
    data: [
      { name: 'main', commit_sha: 'a', is_default: true, is_protected: true },
      { name: 'develop', commit_sha: 'b', is_default: false, is_protected: false },
    ],
    isLoading: false,
  }),
}))
vi.mock('@/api/hooks/project-sessions', () => ({ useSetBaseBranch: () => ({ choose, isPending: false }) }))

const chat = (over = {}) => ({
  target: sessionTarget('p1', 's1'),
  branch: '',
  hasPr: false,
  prNumber: null,
  base: '',
  apps: [],
  isMade: true,
  ...over,
})

describe('BaseBranchPicker', () => {
  beforeEach(() => choose.mockReset())

  it('should start from the default branch and choose another', async () => {
    render(<BaseBranchPicker projectId="p1" work={chat()} />)

    await userEvent.click(screen.getByRole('button', { name: 'Base branch: main' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /develop/ }))

    expect(choose).toHaveBeenCalledWith('develop', expect.anything())
  })

  it('should keep the default as no choice, so it follows the repository', async () => {
    render(<BaseBranchPicker projectId="p1" work={chat({ base: 'develop' })} />)

    await userEvent.click(screen.getByRole('button', { name: 'Base branch: develop' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /main/ }))

    expect(choose).toHaveBeenCalledWith('', expect.anything())
  })

  it('should offer nothing once the chat has pushed', () => {
    render(<BaseBranchPicker projectId="p1" work={chat({ branch: 'agent/abc' })} />)

    expect(screen.queryByRole('button', { name: /Base branch/ })).not.toBeInTheDocument()
  })
})
