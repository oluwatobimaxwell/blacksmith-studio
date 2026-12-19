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

  it('should call the API and resolve with Studio’s answer', async () => {
    const page = new FakeStudioPage()
    const screen = await connected(page)

    const answer = screen.request('PATCH', 'tickets/t1/', { title: 'New' })
    expect(page.last).toMatchObject({
      method: 'studio/request',
      params: { method: 'PATCH', path: 'tickets/t1/', body: { title: 'New' } },
    })
    page.answerLast({ status: 200, body: { id: 't1' } })

    await expect(answer).resolves.toEqual({ status: 200, body: { id: 't1' } })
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

    const waiting = screen.request('GET', 'tickets/')
    screen.close()

    await expect(waiting).rejects.toThrow('closed')
  })
})
