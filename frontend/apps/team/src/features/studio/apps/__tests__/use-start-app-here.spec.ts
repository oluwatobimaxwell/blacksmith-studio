import { afterEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import type { SessionAppAdded } from '@blacksmith/api'
import { useStartAppHere } from '../hooks/use-start-app-here'

let added: Partial<SessionAppAdded> | undefined
const add = vi.fn((_app: string, then?: (result: unknown) => void) => then?.(added))
const ask = vi.fn()
const toast = vi.fn()

vi.mock('../../run/hooks/use-chat-app-edits', () => ({ useChatAppEdits: () => ({ add, isPending: false }) }))
vi.mock('../components/app-agent-context', () => ({ useAppAgentContext: () => ({ ask }) }))
vi.mock('@blacksmith/ui-kit', async (actual) => ({
  ...(await actual<typeof import('@blacksmith/ui-kit')>()),
  useToast: () => toast,
}))

const start = () =>
  renderHook(() =>
    useStartAppHere({
      target: { kind: 'session', projectId: 'p1', sessionId: 's1' },
      sourceApp: 'app-1',
      name: 'Agreement Desk',
    }),
  ).result.current.start()

describe('useStartAppHere', () => {
  afterEach(() => vi.clearAllMocks())

  it('should only add the app when the server started its dev at once on the running machine', () => {
    added = { dev_started: true }

    start()

    expect(add).toHaveBeenCalledWith('app-1', expect.any(Function))
    expect(ask).not.toHaveBeenCalled()
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: 'It opens here once it runs.' }))
  })

  it('should ask an ended chat to start the app, which wakes it, when the server could not start it yet', () => {
    added = { dev_started: false }

    start()

    expect(ask).toHaveBeenCalledWith(expect.stringContaining('Start Agreement Desk in dev'))
  })

  it('should leave a chat not yet made be: its first message brings the app in', () => {
    added = undefined

    start()

    expect(ask).not.toHaveBeenCalled()
    expect(toast).toHaveBeenCalledWith(expect.objectContaining({ description: 'It starts when the chat next works.' }))
  })
})
