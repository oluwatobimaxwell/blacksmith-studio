import { describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { SandboxMachine } from '@blacksmith/api'
import { MachineSection } from '../components/machines/machine-section'
import { CodeSection } from '../components/code-section'

const WORKING: SandboxMachine = {
  id: 'a',
  name: 'bsx-3f2a9c1e-0000',
  state: 'ready',
  busy_with: 'implement',
  message: '',
  os_name: 'Debian GNU/Linux 12 (bookworm)',
  kernel: '6.10.14-linuxkit',
  arch: 'aarch64',
  created_at: '2026-09-25T10:00:00Z',
  ready_at: '2026-09-25T10:00:30Z',
  ended_at: null,
  reading: {
    at: '2026-09-25T10:05:00Z',
    cpu_percent: 42.4,
    cpus: 2,
    memory_bytes: 1024 ** 3,
    memory_limit_bytes: 4 * 1024 ** 3,
    network_in_bytes: 2048,
    network_out_bytes: 0,
    processes: 17,
  },
}
const ENDED: SandboxMachine = {
  ...WORKING,
  id: 'b',
  name: 'bsx-77b1d0aa-0000',
  state: 'finished',
  busy_with: null,
  created_at: '2026-09-24T09:00:00Z',
  ended_at: '2026-09-24T09:30:00Z',
  reading: null,
}

const NO_BRANCH = { copy: null, branch: '', canSync: false, isSyncing: false, sync: vi.fn() }
const AHEAD = { text: '2 commits not on GitHub', tone: 'warning' as const, canSync: true }

const NO_LINK = { name: '', url: null }
const BRANCH = { name: 'atl-7-reviews', url: 'https://github.com/acme/ledger/tree/atl-7-reviews' }

const CHANGES = { onOpen: vi.fn(), count: 3 }

describe('MachineSection', () => {
  it('should show the latest machine and how it stands', () => {
    render(<MachineSection machines={[ENDED, WORKING]} />)

    const machine = screen.getByRole('button', { name: 'Agent computer details' })
    expect(within(machine).getByText('bsx-3f2a9c1e')).toBeInTheDocument()
    expect(within(machine).getByText('Working')).toBeInTheDocument()
  })

  it('should say when no machine has started', () => {
    render(<MachineSection machines={[]} />)

    expect(screen.getByText('No agent computer yet')).toBeInTheDocument()
  })

  it('should open the machine in a dialog', async () => {
    render(<MachineSection machines={[WORKING]} />)

    await userEvent.click(screen.getByRole('button', { name: 'Agent computer details' }))

    expect(within(await screen.findByRole('dialog')).getByText('aarch64')).toBeInTheDocument()
  })
})

describe('CodeSection', () => {
  it('should show the branch opening on GitHub, the base it merges into, and what it changed', () => {
    render(<CodeSection branch={BRANCH} base="main" sync={NO_BRANCH} changes={CHANGES} />)

    expect(screen.getByRole('link', { name: /atl-7-reviews/ })).toHaveAttribute('href', BRANCH.url)
    expect(screen.getByText('main')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /View changes/ })).toBeInTheDocument()
    expect(screen.getByText('3 files')).toBeInTheDocument()
  })

  it('should say when the branch is not made yet', () => {
    render(<CodeSection branch={NO_LINK} sync={NO_BRANCH} changes={{ onOpen: vi.fn(), count: 0 }} />)

    expect(screen.getByText('Made at its first push')).toBeInTheDocument()
    expect(screen.getByText('None yet')).toBeInTheDocument()
  })

  it('should say what the machine has that GitHub does not, and sync them', async () => {
    const sync = vi.fn()
    render(
      <CodeSection
        branch={BRANCH}
        sync={{ copy: AHEAD, branch: 'atl-7-reviews', canSync: true, isSyncing: false, sync }}
        changes={CHANGES}
      />,
    )

    expect(screen.getByText('2 commits not on GitHub')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Sync' }))
    expect(sync).toHaveBeenCalledOnce()
  })

  it('should say nothing of GitHub while the machine and it are in step', () => {
    render(
      <CodeSection
        branch={BRANCH}
        sync={{
          copy: { text: 'In step with GitHub', tone: 'ok' as const, canSync: false },
          branch: 'atl-7-reviews',
          canSync: false,
          isSyncing: false,
          sync: vi.fn(),
        }}
        changes={CHANGES}
      />,
    )

    expect(screen.queryByText('In step with GitHub')).not.toBeInTheDocument()
  })

  it('should not offer to sync to a reader who may not', () => {
    render(
      <CodeSection
        branch={BRANCH}
        sync={{ copy: AHEAD, branch: 'atl-7-reviews', canSync: false, isSyncing: false, sync: vi.fn() }}
        changes={CHANGES}
      />,
    )

    expect(screen.queryByRole('button', { name: 'Sync' })).not.toBeInTheDocument()
  })
})
