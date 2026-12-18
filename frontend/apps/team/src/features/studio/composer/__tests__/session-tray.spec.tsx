import { beforeEach, describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import { SessionTray } from '../components/session-tray'
import { WorkingStyleMenu } from '../components/working-style-menu'
import { useChatUsage } from '@/api/hooks/chat'
import { useStudioSettings, useUpdateStudioSettings } from '@/api/hooks/studio-settings'
import { controls } from '../../__tests__/controls'

vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  useChatUsage: vi.fn(),
}))
vi.mock('@/api/hooks/studio-settings', () => ({ useStudioSettings: vi.fn(), useUpdateStudioSettings: vi.fn() }))
vi.mock('@/shared/hooks', () => ({ useCurrentProject: () => ({ workspaceId: 'ws-1' }) }))

const totals = {
  calls: 2,
  input_tokens: 1800,
  cached_input_tokens: 4000,
  cache_creation_input_tokens: 800,
  output_tokens: 400,
  total_tokens: 7000,
  credits: 5,
}
const TARGET = { kind: 'task', taskId: 't-1' } as const
const TEAMMATE = { name: 'Maya', avatarUrl: null }
const mutate = vi.fn()

function renderTray(state = controls()) {
  return render(<SessionTray projectId="p-1" controls={state} teammate={TEAMMATE} target={TARGET} canEnd />)
}

describe('SessionTray', () => {
  beforeEach(() => {
    mutate.mockReset()
    vi.mocked(useChatUsage).mockReturnValue({
      data: {
        total: totals,
        runs: [
          {
            run_id: 'r2',
            kind: 'turn',
            agent_slug: 'tunde',
            state: 'running',
            started_at: null,
            ended_at: null,
            totals: { ...totals, total_tokens: 400 },
          },
          {
            run_id: 'r1',
            kind: 'pull_request',
            agent_slug: 'tunde',
            state: 'succeeded',
            started_at: '2026-11-14T10:00:00Z',
            ended_at: null,
            totals: { ...totals, total_tokens: 6600 },
          },
        ],
      },
      isLoading: false,
    } as never)
    vi.mocked(useStudioSettings).mockReturnValue({ data: { working_style: 'build' } } as never)
    vi.mocked(useUpdateStudioSettings).mockReturnValue({
      mutate,
      reset: vi.fn(),
      isPending: false,
      isSuccess: false,
    } as never)
  })

  it("should show the session's tokens in the tray, opening the whole usage", async () => {
    renderTray()

    await userEvent.click(screen.getByRole('button', { name: '7K tokens used this session' }))

    expect(await screen.findByText('2 runs · 7,000 tokens')).toBeInTheDocument()
  })

  it('should offer ending only an open session, and ask first', async () => {
    const onOpen = vi.fn()
    const live = controls({ isLive: true })
    renderTray({ ...live, confirmEnd: { ...live.confirmEnd, onOpen } })

    await userEvent.click(screen.getByRole('button', { name: 'End session' }))

    expect(onOpen).toHaveBeenCalled()
  })

  it('should not offer ending when no session is open', () => {
    renderTray()

    expect(screen.queryByRole('button', { name: 'End session' })).not.toBeInTheDocument()
  })
})

describe('WorkingStyleMenu', () => {
  beforeEach(() => {
    mutate.mockReset()
    vi.mocked(useStudioSettings).mockReturnValue({ data: { working_style: 'build' } } as never)
    vi.mocked(useUpdateStudioSettings).mockReturnValue({
      mutate,
      reset: vi.fn(),
      isPending: false,
      isSuccess: false,
    } as never)
  })

  it('should stay out of the tray while the style is the usual one', () => {
    render(<WorkingStyleMenu />)

    expect(screen.queryByRole('button', { name: /Working style/ })).toBeNull()
  })

  it('should show another style by its name, and save a new one in one pick', async () => {
    vi.mocked(useStudioSettings).mockReturnValue({ data: { working_style: 'explain' } } as never)
    render(<WorkingStyleMenu />)

    await userEvent.click(screen.getByRole('button', { name: 'Working style: Explain as you go' }))
    await userEvent.click(await screen.findByRole('menuitemradio', { name: /Teach me/ }))

    expect(mutate).toHaveBeenCalledWith(
      { path: { org_id: 'ws-1' }, body: { working_style: 'teach' } },
      expect.anything(),
    )
  })
})
