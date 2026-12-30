import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import type { ProjectSandbox } from '@blacksmith/api'
import { SandboxesDrawer } from '../components/sandboxes-drawer'
import { sandbox } from './sandbox-fixture'

const mutate = vi.fn()
const scopes: string[] = []
let sandboxes: ProjectSandbox[] = []

vi.mock('@/api/hooks/project-sandboxes', () => ({
  useProjectSandboxes: (_projectId: string, scope: string) => {
    scopes.push(scope)
    return { data: { in_use: 4, limit: 4, sandboxes }, isLoading: false }
  },
  useFreeSandbox: () => ({ mutate, isPending: false, variables: undefined }),
}))
vi.mock('@/api/hooks/ai', () => ({
  useTeammates: () => ({ data: [{ kind: 'agent', id: 'agent:maya', name: 'Maya' }] }),
}))

const freedWith = () => mutate.mock.calls[0]?.[0]

describe('SandboxesDrawer', () => {
  beforeEach(() => mutate.mockReset())

  it('should free an idle sandbox at once', async () => {
    sandboxes = [sandbox()]
    const { user } = render(<SandboxesDrawer projectId="p1" isOpen onClose={vi.fn()} />)

    expect(screen.getByText('4 of 4 machines in use across this workspace')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Free up' }))

    expect(freedWith()).toEqual({ path: { project_id: 'p1', sandbox_id: 's1' }, body: { stop_turn: false } })
  })

  it('should ask before stopping the turn of an agent working in it', async () => {
    sandboxes = [sandbox({ is_busy: true, agent_slug: 'maya', busy_with: 'implement' })]
    const { user } = render(<SandboxesDrawer projectId="p1" isOpen onClose={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Stop and free' }))
    expect(mutate).not.toHaveBeenCalled()
    expect(screen.getByText("Stop Maya's turn to free this sandbox?")).toBeInTheDocument()
    expect(screen.getByText(/What it changed so far is pushed to its branch/)).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Stop and free' }).at(-1)!)
    expect(freedWith().body).toEqual({ stop_turn: true })
  })

  it('should not let someone free a sandbox that is not theirs', () => {
    sandboxes = [sandbox({ can_free: false, free_refusal: 'Only a project admin can free it.' })]
    render(<SandboxesDrawer projectId="p1" isOpen onClose={vi.fn()} />)

    expect(screen.queryByRole('button', { name: 'Free up' })).not.toBeInTheDocument()
    expect(screen.getByText('Not yours')).toBeInTheDocument()
  })

  it('should list other projects’ sandboxes, freed through their own project', async () => {
    sandboxes = [sandbox({ project_id: 'p2', project_name: 'Billing' })]
    const { user } = render(<SandboxesDrawer projectId="p1" isOpen onClose={vi.fn()} />)

    await user.click(screen.getByRole('tab', { name: 'Other projects' }))
    expect(scopes.at(-1)).toBe('others')
    expect(screen.getByText(/^Billing · Ada · Idle/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Free up' }))
    expect(freedWith().path).toEqual({ project_id: 'p2', sandbox_id: 's1' })
  })

  it('should say when the project runs none', () => {
    sandboxes = []
    render(<SandboxesDrawer projectId="p1" isOpen onClose={vi.fn()} />)

    expect(screen.getByText('No sandbox is running in this project')).toBeInTheDocument()
  })
})
