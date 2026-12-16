import { describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { useStudioPanel } from '../hooks/use-studio-panel'
import { STUDIO_CHAT } from '../utils'

const handOver = vi.hoisted(() => ({ to: (_: { session_id?: string }) => {} }))
const view = vi.hoisted(() => ({ isOpen: false, open: vi.fn(), close: vi.fn() }))
const shown = vi.hoisted(() => ({ show: vi.fn(), showDefault: vi.fn(), sessionId: null, session: null }))

vi.mock('@/api/ws-v2', () => ({
  useLiveHandOver: (_project: string, _where: object, onHandedOver: (event: { session_id?: string }) => void) => {
    handOver.to = onHandedOver
  },
}))
vi.mock('../hooks/use-panel-view', () => ({ usePanelView: () => view }))
vi.mock('../hooks/use-panel-session', () => ({ usePanelSession: () => shown }))
vi.mock('@/features/agent-worker', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  useChatModals: () => ({ closeHistory: vi.fn() }),
}))
vi.mock('../hooks/use-panel-start', () => ({ usePanelStart: () => ({}) }))
vi.mock('../hooks/use-panel-delete', () => ({ usePanelDelete: () => ({}) }))
vi.mock('@/api/hooks/project-sessions', () => ({ useDeleteProjectSession: () => ({}) }))
vi.mock('../hooks/use-panel-teammate', () => ({ usePanelTeammate: () => ({}) }))
vi.mock('../hooks/use-open-named-chat', () => ({ useOpenNamedChat: () => {} }))

describe('useStudioPanel', () => {
  it('should turn to the chat work was handed to, and open the panel', () => {
    renderHook(() => useStudioPanel('p1', STUDIO_CHAT))

    handOver.to({ session_id: 's-9' })

    expect(shown.show).toHaveBeenCalledWith('s-9')
    expect(view.open).toHaveBeenCalled()
  })
})
