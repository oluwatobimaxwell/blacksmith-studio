import { sessionTarget, taskTarget } from '@/api/hooks/chat'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { DesignView } from '../components/view/design-view'
import { DesignNotesChatContext } from '../components/design-notes/design-notes-chat-context'

const { environment, project, environments } = vi.hoisted(() => ({
  environment: { current: null as { url: string; frame: string } | null },
  project: { current: { id: 'p1', can_manage: true } },
  environments: { current: [] as object[] },
}))

vi.mock('@/api/hooks/projects', () => ({
  useTestEnvironment: () => ({ environment: environment.current, isLoading: false }),
}))
vi.mock('@/shared/hooks', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useCurrentProject: () => ({ project: project.current }),
}))
vi.mock('@blacksmith/common/queries/deployments', () => ({
  useEnvironments: () => ({ data: environments.current, isLoading: false }),
}))
vi.mock('../hooks/use-design-note-composer', () => ({
  useDesignNoteComposer: () => ({
    canWrite: false,
    snip: { isChoosing: false, isSupported: false },
    pick: { isPicking: false, isSupported: false },
  }),
}))
vi.mock('@/shared/hooks/use-build-path', () => ({ useBuildPath: () => ({ build: () => '/p1/settings/work' }) }))

const frame = () => screen.getByTitle('Test environment')
const session = {
  target: sessionTarget('p1', 's1'),
  branch: 'feat/chat',
  hasPr: false,
  prNumber: null,
  base: '',
  apps: [],
  isMade: true,
}
const ticket = { target: taskTarget('t1'), branch: 'feat/s1-001', hasPr: true, prNumber: 7, base: '', apps: [], isMade: true }

describe('DesignView', () => {
  beforeEach(() => {
    environment.current = { url: 'https://staging.example.com', frame: 'allowed' }
    project.current = { id: 'p1', can_manage: true }
    environments.current = []
  })

  it("should show a ticket on its own branch's feature environment, never staging", () => {
    environments.current = [
      {
        kind: 'feature',
        branch: 'feat/s1-001',
        taken_down_at: null,
        live: { url: 'https://s1-001.preview.example.com' },
      },
    ]
    render(<DesignView work={ticket} />)

    expect(frame()).toHaveAttribute('src', 'https://s1-001.preview.example.com')
  })

  it('should send a ticket whose branch is not deployed to Go live, rather than show staging', () => {
    render(<DesignView work={ticket} />)

    expect(screen.queryByTitle('Test environment')).toBeNull()
    expect(screen.getByText('Deploy this branch to review its design')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Go live' })).toBeInTheDocument()
  })

  it("should show a chat's work on its branch's feature environment once it is deployed", () => {
    environments.current = [
      { kind: 'feature', branch: 'feat/chat', taken_down_at: null, live: { url: 'https://chat.preview.example.com' } },
    ]
    render(<DesignView work={session} />)

    expect(frame()).toHaveAttribute('src', 'https://chat.preview.example.com')
  })

  it("should say the branch's deploy failed and have the teammate fix it", async () => {
    environments.current = [
      { kind: 'feature', branch: 'feat/s1-001', taken_down_at: null, live: null, latest: { state: 'failed' } },
    ]
    const fixPreview = vi.fn()
    render(
      <DesignNotesChatContext.Provider
        value={{ teammate: { name: 'Maya', avatarUrl: null }, attach: vi.fn(), fixPreview }}
      >
        <DesignView work={ticket} />
      </DesignNotesChatContext.Provider>,
    )

    expect(screen.getByText("This branch's last deploy failed")).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Fix with Maya' }))
    expect(fixPreview).toHaveBeenCalled()
  })

  it('should offer no fix where the reader cannot chat', () => {
    render(<DesignView work={ticket} />)

    expect(screen.queryByRole('button', { name: /^Fix with/ })).toBeNull()
  })

  it('should show the test environment in a frame', () => {
    render(<DesignView work={session} />)

    expect(frame()).toHaveAttribute('src', 'https://staging.example.com')
    expect(screen.getByRole('link', { name: 'Open in a new tab' })).toHaveAttribute(
      'href',
      'https://staging.example.com',
    )
  })

  it('should open a path typed in the address bar on the test environment', async () => {
    render(<DesignView work={session} />)

    const bar = screen.getByRole('textbox', { name: 'Address' })
    await userEvent.clear(bar)
    await userEvent.type(bar, '/settings{Enter}')

    expect(frame()).toHaveAttribute('src', 'https://staging.example.com/settings')
  })

  it('should narrow the frame to the width picked', async () => {
    render(<DesignView work={session} />)

    await userEvent.click(screen.getByRole('tab', { name: 'Phone' }))

    expect(frame().parentElement).toHaveStyle({ width: '390px' })
  })

  it('should say how to let the site be framed, and offer a new tab meanwhile, when it refuses', () => {
    environment.current = { url: 'https://staging.example.com', frame: 'refused' }
    render(<DesignView work={session} />)

    expect(screen.queryByTitle('Test environment')).toBeNull()
    expect(screen.getByText("This site can't be shown here yet")).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: /open in a new tab/i })[0]).toHaveAttribute(
      'href',
      'https://staging.example.com',
    )
  })

  it('should send a manager to the settings when no test environment is set', () => {
    environment.current = { url: '', frame: 'unknown' }
    render(<DesignView work={session} />)

    expect(screen.getByRole('link', { name: 'Set the test environment' })).toHaveAttribute('href', '/p1/settings/work')
  })

  it('should tell anyone else who sets it', () => {
    environment.current = { url: '', frame: 'unknown' }
    project.current = { id: 'p1', can_manage: false }
    render(<DesignView work={session} />)

    expect(screen.getByText(/ask whoever manages the project/i)).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Set the test environment' })).toBeNull()
  })
})
