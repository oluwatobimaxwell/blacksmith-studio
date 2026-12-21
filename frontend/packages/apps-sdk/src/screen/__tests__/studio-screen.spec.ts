import type { AppTicket, PaginatedAppTicketList } from '../../api'
import { StudioError } from '../../protocol/studio-error'
import { StudioRefused } from '../studio-refused'
import { BRIDGE_PROTOCOL } from '../../protocol'
import { CONTEXT, FakeStudioPage, connected } from './fake-studio-page'

describe('StudioScreen', () => {
  it('should start the bridge and say it is ready', async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page, { tab: 'open' })

    expect(page.posted[0]).toMatchObject({ method: 'ui/initialize', params: { protocolVersion: BRIDGE_PROTOCOL } })
    expect(page.last).toEqual({ jsonrpc: '2.0', method: 'ui/notifications/initialized', params: {} })
    expect(screen.context.studio.projectId).toBe('p1')
    expect(screen.savedState).toEqual({ tab: 'open' })
    expect(screen.capabilities.studio.request).toBe(true)
  })

  it('should make a typed call with its path, query and body and resolve with the JSON', async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)

    const updated = screen.updateTicket({ id: 't1', title: 'New' })
    expect(page.last).toMatchObject({
      method: 'studio/request',
      params: { method: 'PATCH', path: 'tickets/t1/', body: { title: 'New' } },
    })
    page.answerLast({ status: 200, body: { id: 't1' } })
    await expect(updated).resolves.toEqual({ id: 't1' })

    void screen.getTickets({ status: 'todo', is_open: true })
    expect(page.last).toMatchObject({ params: { method: 'GET', path: 'tickets/?is_open=true&status=todo' } })
  })

  it('should type each call by the schema', async () => {
    const screen = await connected(new FakeStudioPage())

    expectTypeOf(screen.getTickets).returns.resolves.toEqualTypeOf<PaginatedAppTicketList>()
    expectTypeOf(screen.getTicket).parameter(0).toEqualTypeOf<{ id: string }>()
    expectTypeOf(screen.createTicket).returns.resolves.toEqualTypeOf<AppTicket>()
    // @ts-expect-error a ticket's status is one Studio knows
    expectTypeOf(screen.getTickets).toBeCallableWith({ status: 'someday' })
  })

  it('should throw StudioError when Studio answers a call with a failure', async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)

    const ticket = screen.getTicket({ id: 'gone' })
    page.answerLast({ status: 404, body: { detail: 'Not found.' } })

    await expect(ticket).rejects.toBeInstanceOf(StudioError)
    await expect(ticket).rejects.toMatchObject({ status: 404 })
  })

  it("should call the app's own backend under server/", async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)

    void screen.server.post('/greet', { name: 'Ada' })

    expect(page.last).toMatchObject({ params: { method: 'POST', path: 'server/greet', body: { name: 'Ada' } } })
  })

  it("should put and delete on the app's own backend, settling with null on an empty answer", async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)

    void screen.server.put('/kudos/k1', { text: 'Thanks' })
    expect(page.last).toMatchObject({ params: { method: 'PUT', path: 'server/kudos/k1', body: { text: 'Thanks' } } })

    const removed = screen.server.delete('/kudos/k1')
    expect(page.last).toMatchObject({ params: { method: 'DELETE', path: 'server/kudos/k1' } })
    page.answerLast({ status: 204, body: null })

    await expect(removed).resolves.toBeNull()
  })

  it('should reject a call Studio refuses, with its reason', async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)

    const card = screen.pickCard('Q3', 'The plan')
    page.refuseLast('Studio does not offer studio/card here.')

    await expect(card).rejects.toBeInstanceOf(StudioRefused)
    await expect(card).rejects.toThrow('Studio does not offer studio/card here.')
  })

  it('should send messages, tool calls and the view in the shapes Studio reads', async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)

    void screen.writeMessage('Plan the quarter')
    expect(page.last).toMatchObject({
      method: 'ui/message',
      params: { role: 'user', content: [{ type: 'text', text: 'Plan the quarter' }] },
    })
    void screen.callTool('greet', { name: 'tab' })
    expect(page.last).toMatchObject({ method: 'tools/call', params: { name: 'greet', arguments: { name: 'tab' } } })
    void screen.saveState({ tab: 'done' })
    expect(page.last).toMatchObject({ method: 'studio/state/set', params: { state: { tab: 'done' } } })
  })

  it('should tell Studio its route only where Studio keeps it', async () => {
    const keeping = new FakeStudioPage()
    const tab = await connected(keeping, null, { route: true })
    const picker = new FakeStudioPage()
    const card = await connected(picker)

    void tab.saveRoute('/tickets/t1')
    await card.saveRoute('/cards/milestone')

    expect(keeping.last).toMatchObject({ method: 'studio/route/set', params: { route: '/tickets/t1' } })
    expect(picker.last).toMatchObject({ method: 'ui/notifications/initialized' })
  })

  it('should follow context changes and ignore other windows', async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)
    const seen = vi.fn()
    screen.onContextChange(seen)

    const dark = { ...CONTEXT, theme: 'dark' }
    page.send({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: dark }, {})
    expect(screen.context.theme).toBe('light')

    page.send({ jsonrpc: '2.0', method: 'ui/notifications/host-context-changed', params: dark })
    expect(screen.context.theme).toBe('dark')
    expect(seen).toHaveBeenCalledWith(dark)
  })

  it('should reject calls still waiting when it closes', async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)

    const waiting = screen.getTickets()
    screen.close()

    await expect(waiting).rejects.toThrow('closed')
  })
})
