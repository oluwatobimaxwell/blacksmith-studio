import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen, within } from '@testing-library/react'
import { render } from '@blacksmith/test-utils'
import type { Machine, MachineDisk } from '@blacksmith/api'
import { MachineDiskTab } from '../components/machine-disk-tab'

const { disk, survey, clean } = vi.hoisted(() => ({
  disk: { current: null as MachineDisk | null },
  survey: vi.fn(),
  clean: vi.fn(),
}))

vi.mock('../../queries/machines', () => ({
  useMachineDisk: () => ({
    disk: disk.current,
    isLoading: false,
    isAsking: false,
    survey,
    clean,
  }),
}))
vi.mock('../../hooks/use-current-workspace', () => ({ useCurrentWorkspace: () => ({ workspaceId: 'org' }) }))

const machine = {
  id: 'm1',
  name: 'Box',
  state: 'online',
  shares: { cpu: null, memory: null, disk: 40 },
  facts: {},
  usage: {},
} as unknown as Machine
const SURVEYED: MachineDisk = {
  survey: {
    images: { count: 4, unused_count: 2, reclaimable_bytes: 2 * 1024 ** 3 },
    build_cache: { reclaimable_bytes: 1024 ** 3 },
    containers: { stopped_count: 1, reclaimable_bytes: 0 },
    volumes: [
      {
        name: 'shop_db',
        size_bytes: 1024 ** 3,
        project: 'shop',
        created_at: '',
        environment: 'Shop · Feature feat/x',
        is_taken_down: true,
      },
    ],
  },
  surveyed_at: new Date().toISOString(),
  working: '',
  error: '',
}

describe('MachineDiskTab', () => {
  beforeEach(() => {
    survey.mockClear()
    clean.mockClear()
    disk.current = SURVEYED
  })

  it('should start with what comes back ticked, saying how much it frees', () => {
    render(<MachineDiskTab machine={machine} />)

    expect(screen.getByRole('checkbox', { name: 'Unused images' })).toBeChecked()
    expect(screen.getByRole('checkbox', { name: 'Delete shop_db' })).not.toBeChecked()
    expect(screen.getByText('Shop · Feature feat/x')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Free 3.0 GB' })).toBeEnabled()
  })

  it('should free what comes back at once, with no volume', async () => {
    const { user } = render(<MachineDiskTab machine={machine} />)

    await user.click(screen.getByRole('button', { name: 'Free 3.0 GB' }))

    expect(clean).toHaveBeenCalledWith(
      { images: true, build_cache: true, containers: true, volumes: [] },
      expect.anything(),
    )
  })

  it('should ask before deleting a volume, naming it', async () => {
    const { user } = render(<MachineDiskTab machine={machine} />)

    await user.click(screen.getByRole('checkbox', { name: 'Delete shop_db' }))
    await user.click(screen.getByRole('button', { name: 'Free 4.0 GB' }))
    expect(clean).not.toHaveBeenCalled()

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/shop_db: their data is deleted from Box/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Delete and free' }))

    expect(clean).toHaveBeenCalledWith(expect.objectContaining({ volumes: ['shop_db'] }), expect.anything())
  })

  it('should look at a disk never looked at, once, when the tab opens', () => {
    disk.current = { working: '' }
    render(<MachineDiskTab machine={machine} />)

    expect(survey).toHaveBeenCalledTimes(1)
    expect(screen.getByText('Not looked at yet')).toBeInTheDocument()
  })
})
