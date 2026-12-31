import { describe, expect, it, vi } from 'vitest'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { TaskMessage } from '@blacksmith/api'
import type { Callbacks } from '@blacksmith/common/utils'
import type { ChatTarget } from '@/api/hooks/chat'
import { useStudioComposer } from '../hooks/use-studio-composer'

const send = vi.hoisted(() => vi.fn())
const handIn = vi.hoisted(() => vi.fn())
const handToChat = vi.hoisted(() => vi.fn())
const navigate = vi.hoisted(() => vi.fn())
const worked = vi.hoisted(() => ({ current: [] as unknown[] }))
const upload = vi.hoisted(() => vi.fn())
const review = vi.hoisted(() => ({ current: { notes: [] as unknown[] } }))
const codeReview = vi.hoisted(() => ({ current: [] as unknown[] }))
vi.mock('@/api/hooks/chat', async (original) => ({
  ...(await original<typeof import('@/api/hooks/chat')>()),
  usePostChatMessage: () => ({ send }),
  useChatDesignReview: () => ({ state: review.current, isLoading: false }),
  useChatCodeReview: () => ({ notes: codeReview.current, isLoading: false }),
}))
vi.mock('@blacksmith/common/queries/uploads', () => ({ useGrantedUpload: () => upload }))
vi.mock('@/api/hooks/project-sessions', () => ({
  useHandInTicket: () => ({ handIn, isPending: false }),
  useTaskToChat: () => ({ hand: handToChat, isPending: false }),
  AGENT_SESSION_KIND: 'agent',
  useMakeNewChat: () => (callbacks: { onSuccess?: () => void }) => callbacks.onSuccess?.(),
}))
vi.mock('@/api/ws-v2', async (original) => ({
  ...(await original<typeof import('@/api/ws-v2')>()),
  useLiveSessionTickets: () => ({ data: worked.current }),
}))
vi.mock('react-router-dom', async (original) => ({
  ...(await original<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
  useMatch: () => null,
}))
vi.mock('@/shared/hooks/use-build-path', () => ({
  useBuildPath: () => ({ build: (_: string, ids: { sessionId: string }) => `/studio/${ids.sessionId}` }),
}))
vi.mock('../../tickets/hooks/use-open-tickets-tab', () => ({ useOpenTicketsTab: () => null }))

function composer(
  over: { canChat?: boolean; hasTeammate?: boolean; messages?: TaskMessage[]; target?: ChatTarget } = {},
) {
  return renderHook(
    (props: { messages: TaskMessage[] }) =>
      useStudioComposer({
        target: over.target ?? { kind: 'task', taskId: 't1' },
        teammateName: 'Maya',
        canChat: true,
        hasTeammate: true,
        ...over,
        messages: props.messages,
      }),
    { initialProps: { messages: over.messages ?? [] } },
  )
}

/** A step that answers through its last argument's callbacks: with this result, or refused with this error. */
const answers =
  (result: unknown) =>
  (...args: unknown[]) =>
    (args.at(-1) as Callbacks<unknown>).onSuccess?.(result)
const refuses =
  (error: Error) =>
  (...args: unknown[]) =>
    (args.at(-1) as Callbacks<unknown>).onError?.(error)

const saved = (id: string, body: string) => ({ id, body, attachments: [] }) as unknown as TaskMessage
const file = (name: string) => new File(['x'], name, { type: 'text/plain' })

describe('useStudioComposer', () => {
  it('should address the teammate by name', () => {
    expect(composer().result.current.placeholder).toBe('Message Maya')
  })

  it('should show a message the moment it is sent, trimmed, and nothing for a blank one', async () => {
    send.mockReset()
    const { result } = composer()

    act(() => result.current.send('   '))
    act(() => result.current.send('  Add the button  '))

    expect(result.current.pending.map((each) => [each.body, each.status])).toEqual([['Add the button', 'sending']])
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1))
    expect(send.mock.calls[0]![0]).toEqual({ body: 'Add the button', uploadIds: [], designNoteIds: [] })
  })

  it('should keep the sent copy until the server shows the message back', async () => {
    send.mockReset().mockImplementation(answers(saved('m1', 'Add the button')))
    const { result, rerender } = composer()

    act(() => result.current.send('Add the button'))
    await waitFor(() => expect(result.current.pending[0]?.messageId).toBe('m1'))
    rerender({ messages: [saved('m1', 'Add the button')] })

    expect(result.current.pending).toEqual([])
  })

  it('should keep a message that did not go, with why, to send again or remove', async () => {
    send.mockReset().mockImplementationOnce(refuses(new Error('There is not enough credit left to run this.')))
    const { result } = composer()

    act(() => result.current.send('Add the button'))
    await waitFor(() => expect(result.current.pending[0]?.status).toBe('failed'))
    expect(result.current.pending[0]?.error).toMatch(/not enough credit/)

    act(() => result.current.retry(result.current.pending[0]!.key))
    expect(result.current.pending[0]?.status).toBe('sending')
    await waitFor(() => expect(send).toHaveBeenCalledTimes(2))

    act(() => result.current.discard(result.current.pending[0]!.key))
    expect(result.current.pending).toEqual([])
  })

  it('should upload the files first and send them with the message', async () => {
    send.mockReset()
    upload.mockReset().mockImplementationOnce(answers('u1')).mockImplementationOnce(answers('u2'))
    const { result } = composer()

    act(() => result.current.send('See these', [file('a.txt'), file('b.txt')]))

    expect(result.current.pending[0]?.attachments.map((each) => each.name)).toEqual(['a.txt', 'b.txt'])
    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        { body: 'See these', uploadIds: ['u1', 'u2'], designNoteIds: [] },
        expect.anything(),
      ),
    )
    expect(upload).toHaveBeenCalledWith(expect.any(File), 't1', expect.anything())
  })

  it('should pass design notes on with the next message, as the skill that fixes them, with their ids', async () => {
    send.mockReset()
    review.current = {
      notes: [
        {
          id: 'a1b2c3d4-0000',
          text: 'Cut off.',
          page_url: 'https://s.test/login',
          width: 'phone',
          picture_url: 'https://cdn/p.png',
          state: 'open',
        },
      ],
    }
    localStorage.clear()
    const { result } = composer()

    act(() => result.current.addDesignNotes(['a1b2c3d4-0000']))
    expect(result.current.designNotes.map((note) => note.id)).toEqual(['a1b2c3d4-0000'])
    act(() => result.current.sendDraft('Please', []))

    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        {
          body: '/design-notes\n\n**Design note a1b2c3d4** · /login · Phone · picture attached\n> Cut off.\n\nPlease',
          uploadIds: [],
          designNoteIds: ['a1b2c3d4-0000'],
        },
        expect.anything(),
      ),
    )
    expect(result.current.designNotes).toEqual([])
    review.current = { notes: [] }
  })

  it('should send a message that is only files', async () => {
    send.mockReset()
    upload.mockReset().mockImplementation(answers('u1'))
    const { result } = composer()

    act(() => result.current.send('  ', [file('a.txt')]))

    await waitFor(() =>
      expect(send).toHaveBeenCalledWith({ body: '', uploadIds: ['u1'], designNoteIds: [] }, expect.anything()),
    )
  })

  it('should not upload the files again when a message is sent again', async () => {
    send.mockReset().mockImplementationOnce(refuses(new Error('No credit.')))
    upload.mockReset().mockImplementation(answers('u1'))
    const { result } = composer()

    act(() => result.current.send('See this', [file('a.txt')]))
    await waitFor(() => expect(result.current.pending[0]?.status).toBe('failed'))
    act(() => result.current.retry(result.current.pending[0]!.key))

    await waitFor(() => expect(send).toHaveBeenCalledTimes(2))
    expect(upload).toHaveBeenCalledTimes(1)
  })

  it('should keep a message whose file did not upload, to send again', async () => {
    send.mockReset()
    upload.mockReset().mockImplementation(refuses(new Error('The upload was refused.')))
    const { result } = composer()

    act(() => result.current.send('See this', [file('a.txt')]))

    await waitFor(() => expect(result.current.pending[0]?.status).toBe('failed'))
    expect(send).not.toHaveBeenCalled()
  })

  it('should be shut, and say why, to someone who may not chat', () => {
    const { result } = composer({ canChat: false })

    expect(result.current.isDisabled).toBe(true)
    expect(result.current.disabledReason).toMatch(/owner/)
  })

  it('should be shut while no teammate is on the ticket', () => {
    const { result } = composer({ hasTeammate: false })

    expect(result.current.isDisabled).toBe(true)
    expect(result.current.disabledReason).toMatch(/Put the agent/)
  })

  it('should send the code waiting above the box with the next message, and clear it', async () => {
    window.localStorage.clear()
    send.mockReset()
    const { result } = composer()

    act(() => result.current.addReference({ kind: 'path', path: 'src/app.ts', isFolder: false }))
    act(() => result.current.sendDraft('Look at this', []))

    expect(result.current.pending[0]?.body).toBe('@src/app.ts\n\nLook at this')
    expect(result.current.references).toEqual([])
  })

  it('should point at the same file once however often it is dropped', () => {
    window.localStorage.clear()
    const { result } = composer()

    act(() => result.current.addReference({ kind: 'path', path: 'src/app.ts', isFolder: false }))
    act(() => result.current.addReference({ kind: 'path', path: 'src/app.ts', isFolder: false }))

    expect(result.current.references).toHaveLength(1)
  })

  it('should take only paths dragged from a code tree, and only while it can chat', () => {
    expect(composer().result.current.acceptsDrop(['application/x-blacksmith-code-path'])).toBe(true)
    expect(composer().result.current.acceptsDrop(['Files'])).toBe(false)
    expect(composer({ canChat: false }).result.current.acceptsDrop(['application/x-blacksmith-code-path'])).toBe(false)
  })

  it('should take a design note dropped on it, to pass on with the next message', () => {
    window.localStorage.clear()
    review.current = { notes: [{ id: 'n1', text: 'Cut off.', state: 'open' }] }
    const { result } = composer()
    const dropped = {
      getData: (type: string) => (type === 'application/x-blacksmith-design-note' ? 'n1' : ''),
    } as DataTransfer

    expect(result.current.acceptsDrop(['application/x-blacksmith-design-note'])).toBe(true)
    act(() => result.current.drop(dropped))

    expect(result.current.designNotes.map((note) => note.id)).toEqual(['n1'])
  })

  it('should pass review comments on with the next message, as the skill that fixes them, with their lines', async () => {
    send.mockReset()
    localStorage.clear()
    codeReview.current = [
      {
        id: 'c0ffee00-1111',
        path: 'src/api.py',
        start_line: 4,
        end_line: 6,
        side: 'new',
        quote: 'def get():',
        text: 'Say what failed.',
        state: 'open',
      },
    ]
    const { result } = composer()
    const dropped = {
      getData: (type: string) => (type === 'application/x-blacksmith-code-note' ? 'c0ffee00-1111' : ''),
    } as DataTransfer

    expect(result.current.acceptsDrop(['application/x-blacksmith-code-note'])).toBe(true)
    act(() => result.current.drop(dropped))
    expect(result.current.codeNotes.map((note) => note.id)).toEqual(['c0ffee00-1111'])
    act(() => result.current.sendDraft('Please', []))

    await waitFor(() =>
      expect(send).toHaveBeenCalledWith(
        {
          body: '/code-notes\n\n**Review comment c0ffee00**\nOn `src/api.py` lines 4-6:\n```python\ndef get():\n```\n> Say what failed.\n\nPlease',
          uploadIds: [],
          designNoteIds: [],
        },
        expect.anything(),
      ),
    )
    expect(result.current.codeNotes).toEqual([])
    codeReview.current = []
  })

  it('should hand a picked ticket to a codebase chat with what was written, instead of a plain message', () => {
    send.mockReset()
    handIn.mockReset()
    const { result } = composer({ target: { kind: 'session', projectId: 'p1', sessionId: 's-ticket' } })
    const ticket = { key: 't9', id: 't9', code: 'S1-009', title: 'Add the logout button' }

    act(() => result.current.pickTicket(ticket))
    act(() => result.current.sendDraft('Keep it on the header.', []))

    expect(handIn).toHaveBeenCalledWith('t9', 'Keep it on the header.', expect.anything())
    expect(send).not.toHaveBeenCalled()
  })

  it('should show a handed ticket in the chat at once and take it off the box, so it cannot be sent twice', () => {
    handIn.mockReset()
    const { result, rerender } = composer({ target: { kind: 'session', projectId: 'p1', sessionId: 's-ticket' } })
    const ticket = { key: 't9', id: 't9', code: 'S1-009', title: 'Add the logout button' }

    act(() => result.current.pickTicket(ticket))
    act(() => result.current.sendDraft('Keep it on the header.', []))

    expect(result.current.ticket).toBeNull()
    expect(result.current.hasContext).toBe(false)
    const [shown] = result.current.pending
    expect(shown?.status).toBe('sending')
    expect(shown?.body).toContain('Work on S1-009: Add the logout button')
    expect(shown?.body).toContain('Keep it on the header.')

    act(() => (handIn.mock.calls[0]?.at(-1) as Callbacks<TaskMessage>).onSuccess?.(saved('m9', 'brief')))
    rerender({ messages: [saved('m9', 'brief')] })
    expect(result.current.pending).toEqual([])
  })

  it('should keep a ticket that could not be handed in the chat, to hand again', () => {
    handIn.mockReset()
    handIn.mockImplementationOnce(refuses(new Error('The ticket is taken.')))
    const { result } = composer({ target: { kind: 'session', projectId: 'p1', sessionId: 's-ticket' } })

    act(() => result.current.pickTicket({ key: 't9', id: 't9', code: 'S1-009', title: 'Add the logout button' }))
    act(() => result.current.sendDraft('', []))
    expect(result.current.pending[0]?.status).toBe('failed')

    act(() => result.current.retry(result.current.pending[0]!.key))
    expect(handIn).toHaveBeenLastCalledWith('t9', '', expect.anything())
  })

  it('should still show a message on its way after the chat is left and come back to, settled by the answer meanwhile', () => {
    send.mockReset()
    const left = composer({ target: { kind: 'task', taskId: 't-away' } })
    act(() => left.result.current.send('Add the button'))
    left.unmount()

    act(() => (send.mock.calls[0]?.at(-1) as Callbacks<TaskMessage>).onSuccess?.(saved('m1', 'Add the button')))
    const back = composer({ target: { kind: 'task', taskId: 't-away' } })
    expect(back.result.current.pending.map((each) => each.body)).toEqual(['Add the button'])

    back.rerender({ messages: [saved('m1', 'Add the button')] })
    expect(back.result.current.pending).toEqual([])
  })

  it("should keep each chat's messages on their way to that chat", () => {
    const one = composer({ target: { kind: 'task', taskId: 't-one' } })
    act(() => one.result.current.send('For the first'))

    expect(composer({ target: { kind: 'task', taskId: 't-two' } }).result.current.pending).toEqual([])
  })

  it("should offer no ticket to pick in a ticket's own chat", () => {
    expect(composer().result.current.canPickTicket).toBe(false)
  })

  it("should take a ticket dropped on a codebase chat's box as the ticket to hand it", () => {
    const { result } = composer({ target: { kind: 'session', projectId: 'p1', sessionId: 's-drop' } })
    const types = ['application/x-blacksmith-task', 'application/x-blacksmith-task-ref']
    const data: Record<string, string> = {
      'application/x-blacksmith-task': 't9',
      'application/x-blacksmith-task-ref': JSON.stringify({ id: 't9', code: 'S1-009', title: 'Add the logout button' }),
    }
    const dataTransfer = { types, getData: (type: string) => data[type] ?? '' } as unknown as DataTransfer

    expect(result.current.acceptsDrop(types)).toBe(true)
    act(() => result.current.drop(dataTransfer))

    expect(result.current.ticket).toEqual({ key: 't9', id: 't9', code: 'S1-009', title: 'Add the logout button' })
  })

  it("should not take a ticket dropped on a ticket's own chat", () => {
    expect(composer().result.current.acceptsDrop(['application/x-blacksmith-task'])).toBe(false)
  })

  it('should ask where to work a ticket handed to a chat working another, and start a new chat for it', () => {
    handIn.mockReset()
    handToChat.mockReset()
    worked.current = [{ id: 'st1', task_id: 't1', code: 'S2-001', title: '', status: 'in_progress', added_at: '' }]
    const { result } = composer({ target: { kind: 'session', projectId: 'p1', sessionId: 's-ask' } })
    const ticket = { key: 't2', id: 't2', code: 'S2-002', title: 'Fix the sprint editor' }

    act(() => result.current.pickTicket(ticket))
    act(() => result.current.sendDraft('Start with the goal field.', []))
    expect(handIn).not.toHaveBeenCalled()
    expect(result.current.ticketChoice.ask).toEqual({ ticket, note: 'Start with the goal field.', working: ['S2-001'] })

    act(() => result.current.ticketChoice.newChat())
    expect(handToChat).toHaveBeenCalledWith('t2', 'Start with the goal field.', [], expect.anything())
    act(() =>
      (handToChat.mock.calls[0]?.[3] as { onSuccess: (session: { id: string }) => void }).onSuccess({ id: 's-new' }),
    )
    expect(navigate).toHaveBeenCalledWith('/studio/s-new', undefined)
    expect(result.current.ticket).toBeNull()
    worked.current = []
  })

  it('should carry on without asking when the chat already works the ticket', () => {
    handIn.mockReset()
    worked.current = [{ id: 'st2', task_id: 't2', code: 'S2-002', title: '', status: 'in_progress', added_at: '' }]
    const { result } = composer({ target: { kind: 'session', projectId: 'p1', sessionId: 's-same' } })

    act(() => result.current.pickTicket({ key: 't2', id: 't2', code: 'S2-002', title: 'Fix the sprint editor' }))
    act(() => result.current.sendDraft('Keep going.', []))

    expect(handIn).toHaveBeenCalledWith('t2', 'Keep going.', expect.anything())
    expect(result.current.ticketChoice.ask).toBeNull()
    worked.current = []
  })
})
