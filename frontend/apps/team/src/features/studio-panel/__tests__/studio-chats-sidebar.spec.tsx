import { describe, expect, it, vi } from 'vitest'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { render } from '@blacksmith/test-utils'
import type { ProjectSession } from '@blacksmith/api'
import { StudioChatsSidebar } from '../components/studio-chats-sidebar'
import type { StudioPanelState } from '../hooks/use-studio-panel'
import type { ChatsArea } from '../utils/chats-area'

vi.mock('@/api/hooks/ai', () => ({ useAgents: () => ({ data: [] }) }))
vi.mock('@/api/hooks/project-chats', () => ({
  useProjectChats: () => ({
    chats: [{ id: 'c1', title: 'Where do invoices get their numbers?' }],
    isLoading: false,
    hasMore: false,
    isLoadingMore: false,
    loadMore: vi.fn(),
  }),
  useStartProjectChat: () => ({ start: vi.fn(), isPending: false }),
  useDeleteProjectChat: () => ({ remove: vi.fn(), isPending: false }),
}))

const session = (id: string, title: string) =>
  ({
    id,
    title,
    project: 'p1',
    agent_slug: 'agent',
    branch: 'fix/deploy',
    github_pr_number: null,
    created_at: '2026-11-18T10:00:00Z',
    updated_at: '2026-11-18T10:00:00Z',
  }) as ProjectSession

function show(area: ChatsArea = 'code') {
  const panel = {
    sessions: [session('a', 'Why did the deploy fail?'), session('b', 'Add an export button')],
    sessionId: 'a',
    isLoadingHistory: false,
    select: vi.fn(),
    deleting: null,
    askToDelete: vi.fn(),
    startNew: vi.fn(),
    isStarting: false,
  } as unknown as StudioPanelState
  const onOpened = vi.fn()
  const onHide = vi.fn()
  const onArea = vi.fn()
  render(
    <StudioChatsSidebar
      projectId="p1"
      panel={panel}
      area={area}
      onArea={onArea}
      onOpened={onOpened}
      onHide={onHide}
      notices={null}
      pages={<span>Project pages</span>}
      foot={<span>Account</span>}
    />,
  )
  return { panel, onOpened, onHide, onArea }
}

describe('StudioChatsSidebar', () => {
  it('should shut itself from the switch in its own head', async () => {
    const { onHide } = show()

    await userEvent.click(screen.getByRole('button', { name: 'Hide the chats' }))

    expect(onHide).toHaveBeenCalled()
  })

  it('should list the chats one line each, marking the open one, and open another', async () => {
    const { panel, onOpened } = show()

    expect(screen.getByText('Why did the deploy fail?').closest('[aria-current]')).not.toBeNull()
    await userEvent.click(screen.getByText('Add an export button'))

    expect(panel.select).toHaveBeenCalledWith('b')
    expect(onOpened).toHaveBeenCalled()
  })

  it('should delete a chat from its menu', async () => {
    const { panel } = show()

    const [firstMenu] = screen.getAllByRole('button', { name: 'More for this chat' })
    if (firstMenu) await userEvent.click(firstMenu)
    await userEvent.click(await screen.findByRole('menuitem', { name: 'Delete' }))

    expect(panel.askToDelete).toHaveBeenCalledWith('a')
  })

  it('should start a new chat', async () => {
    const { panel } = show()

    await userEvent.click(screen.getByRole('button', { name: 'New chat' }))

    expect(panel.startNew).toHaveBeenCalled()
  })

  it('should switch to the plain chats from its head', async () => {
    const { onArea } = show()

    await userEvent.click(screen.getByRole('tab', { name: /Chat/ }))

    expect(onArea).toHaveBeenCalledWith('chat')
  })

  it('should list the plain chats in place of the code ones', () => {
    show('chat')

    expect(screen.getByText('Where do invoices get their numbers?')).toBeInTheDocument()
    expect(screen.queryByText('Why did the deploy fail?')).not.toBeInTheDocument()
  })
})
