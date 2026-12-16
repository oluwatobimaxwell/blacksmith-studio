import { describe, expect, it, vi } from 'vitest'
import { startSnipAgent } from './agent'
import { envelope, readAgentMessage, type SnipArea } from './protocol'

const STUDIO = 'https://team.example.com'
const LOCAL_STUDIO = 'http://localhost:5173'

function framedPage() {
  const parent = { postMessage: vi.fn() }
  let onMessage: (event: Partial<MessageEvent>) => void = () => {}
  const page = {
    parent,
    location: { href: 'https://staging.example.com/login' },
    devicePixelRatio: 2,
    innerWidth: 1280,
    innerHeight: 800,
    addEventListener: (_: string, handler: typeof onMessage) => (onMessage = handler),
    removeEventListener: vi.fn(),
  } as unknown as Window
  const capture = vi.fn(async () => new ArrayBuffer(8))
  let moved: (href: string) => void = () => {}
  const watch = vi.fn((_: Window, onChange: typeof moved) => {
    moved = onChange
    return () => {}
  })
  let picker: { onPicked: (element: Element) => void; onCancelled: () => void } | null = null
  const stopPick = vi.fn()
  const pick = vi.fn((_: Window, handlers: NonNullable<typeof picker>) => {
    picker = handlers
    return stopPick
  })
  let follow: { selectors: readonly string[]; onBoxes: (boxes: Record<string, SnipArea | null>) => void } | null = null
  const stopTrack = vi.fn()
  const track = vi.fn((_: Window, selectors: readonly string[], onBoxes: NonNullable<typeof follow>['onBoxes']) => {
    follow = { selectors, onBoxes }
    return stopTrack
  })
  startSnipAgent({ page, allowed: new Set([STUDIO, LOCAL_STUDIO]), capture, watch, pick, track })
  const announced = parent.postMessage.mock.calls.map(([data, origin]) => ({ message: readAgentMessage(data), origin }))
  parent.postMessage.mockClear()
  const send = (data: unknown, from: { origin?: string; source?: unknown } = {}) =>
    onMessage({ data, origin: from.origin ?? STUDIO, source: (from.source ?? parent) as MessageEventSource })
  const replies = () =>
    parent.postMessage.mock.calls.map(([data, origin]) => ({ message: readAgentMessage(data), origin }))
  return {
    send,
    replies,
    capture,
    announced,
    move: (href: string) => moved(href),
    pick,
    stopPick,
    picker: () => picker!,
    track,
    stopTrack,
    follow: () => follow!,
  }
}

describe('startSnipAgent', () => {
  it('should say it is here on starting, to each allowed studio', () => {
    expect(framedPage().announced).toEqual([
      { message: expect.objectContaining({ type: 'ready' }), origin: STUDIO },
      { message: expect.objectContaining({ type: 'ready' }), origin: LOCAL_STUDIO },
    ])
  })

  it('should say where the page has gone, to the studio once it has spoken', () => {
    const page = framedPage()

    page.move('https://staging.example.com/cart')
    page.send(envelope({ type: 'hello' }))
    page.move('https://staging.example.com/checkout')

    expect(page.replies().map(({ message, origin }) => [message?.type, origin])).toEqual([
      ['navigated', STUDIO],
      ['navigated', LOCAL_STUDIO],
      ['ready', STUDIO],
      ['navigated', STUDIO],
    ])
    expect(page.replies()[3]?.message).toMatchObject({ href: 'https://staging.example.com/checkout' })
  })

  it('should say it is here when the studio says hello, to the studio alone', () => {
    const page = framedPage()

    page.send(envelope({ type: 'hello' }))

    expect(page.replies()).toEqual([
      {
        message: expect.objectContaining({
          type: 'ready',
          href: 'https://staging.example.com/login',
          dpr: 2,
          can: ['area', 'element', 'track'],
        }),
        origin: STUDIO,
      },
    ])
  })

  it('should draw the area asked for and send it back as a PNG', async () => {
    const page = framedPage()
    const area = { x: 10, y: 20, width: 300, height: 200 }

    page.send(envelope({ type: 'snip', id: 's1', area }))

    await vi.waitFor(() => expect(page.replies()[0]?.message).toMatchObject({ type: 'snipped', id: 's1', area }))
    expect(page.capture).toHaveBeenCalledWith(area)
  })

  it('should say why when the page could not be drawn', async () => {
    const page = framedPage()
    page.capture.mockRejectedValueOnce(new Error('Out of memory'))

    page.send(envelope({ type: 'snip', id: 's2', area: { x: 0, y: 0, width: 1, height: 1 } }))

    await vi.waitFor(() =>
      expect(page.replies()[0]?.message).toEqual(
        expect.objectContaining({ type: 'failed', id: 's2', reason: 'Out of memory' }),
      ),
    )
  })

  it('should send back the element picked, drawn where it is on screen and described', async () => {
    const page = framedPage()
    const button = document.createElement('button')
    button.textContent = 'Sign in'
    button.getBoundingClientRect = () =>
      ({ left: 10, top: 700, right: 130, bottom: 900, width: 120, height: 200 }) as DOMRect
    document.body.append(button)

    page.send(envelope({ type: 'pick', id: 'p1' }))
    page.picker().onPicked(button)

    await vi.waitFor(() =>
      expect(page.replies()[0]?.message).toMatchObject({
        type: 'picked',
        id: 'p1',
        area: { x: 10, y: 700, width: 120, height: 100 },
        element: { selector: expect.any(String), text: 'Sign in', width: 120, height: 200 },
      }),
    )
    button.remove()
  })

  it('should say a pick was given up when the reviewer pressed Escape', () => {
    const page = framedPage()

    page.send(envelope({ type: 'pick', id: 'p2' }))
    page.picker().onCancelled()

    expect(page.replies()[0]?.message).toEqual(
      expect.objectContaining({ type: 'failed', id: 'p2', reason: 'cancelled' }),
    )
  })

  it('should stop picking when the studio asks, and when a new pick starts', () => {
    const page = framedPage()

    page.send(envelope({ type: 'pick', id: 'p3' }))
    page.send(envelope({ type: 'pick', id: 'p4' }))
    page.send(envelope({ type: 'unpick', id: 'p3' }))
    page.send(envelope({ type: 'unpick', id: 'p4' }))

    expect(page.stopPick).toHaveBeenCalledTimes(2)
    expect(page.replies()).toEqual([])
  })

  it('should ignore other origins, other windows and other messages', () => {
    const page = framedPage()

    page.send(envelope({ type: 'hello' }), { origin: 'https://evil.example.com' })
    page.send(envelope({ type: 'hello' }), { source: {} })
    page.send({ type: 'hello' })
    page.send({ source: 'blacksmith-snip', v: 99, type: 'hello' })

    expect(page.replies()).toEqual([])
  })

  it('should follow the elements the studio pins comments on and tell it their boxes', () => {
    const agent = framedPage()
    agent.send(envelope({ type: 'track', selectors: ['#cta', 'main > h1'] }))

    expect(agent.track).toHaveBeenCalledWith(expect.anything(), ['#cta', 'main > h1'], expect.any(Function))
    agent.follow().onBoxes({ '#cta': { x: 1, y: 2, width: 3, height: 4 }, 'main > h1': null })
    expect(agent.replies()).toEqual([
      {
        message: expect.objectContaining({
          type: 'boxes',
          boxes: { '#cta': { x: 1, y: 2, width: 3, height: 4 }, 'main > h1': null },
        }),
        origin: STUDIO,
      },
    ])
  })

  it('should stop following when told to follow nothing', () => {
    const agent = framedPage()
    agent.send(envelope({ type: 'track', selectors: ['#cta'] }))
    agent.send(envelope({ type: 'track', selectors: [] }))

    expect(agent.stopTrack).toHaveBeenCalledTimes(1)
    expect(agent.track).toHaveBeenCalledTimes(1)
  })
})
