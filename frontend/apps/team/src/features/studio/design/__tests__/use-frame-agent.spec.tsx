import { describe, expect, it, vi } from 'vitest'
import { act, render } from '@testing-library/react'
import { envelope } from '@blacksmith/snip-agent/protocol'
import { useFrameAgent, type FrameAgent } from '../hooks/use-frame-agent'

const PAGE = 'https://staging.example.com'

function mount({ isInline = false } = {}) {
  const seen: { agent: FrameAgent | null } = { agent: null }
  const onPage = vi.fn()
  function Frame() {
    const agent = useFrameAgent(isInline ? '' : `${PAGE}/login`, onPage, { isInline })
    seen.agent = agent
    return <iframe title="page" ref={agent.frame} />
  }
  render(<Frame />)
  const frameWindow = seen.agent!.frame.current!.contentWindow!
  const post = vi.spyOn(frameWindow, 'postMessage').mockImplementation(() => {})
  const hear = (data: unknown, from: { origin?: string; source?: unknown } = {}) =>
    act(() => {
      window.dispatchEvent(
        new MessageEvent('message', {
          data,
          origin: from.origin ?? (isInline ? 'null' : PAGE),
          source: (from.source ?? frameWindow) as MessageEventSource,
        }),
      )
    })
  return { agent: () => seen.agent!, post, hear, onPage }
}

describe('useFrameAgent', () => {
  it('should talk to a document of its own, whose origin is opaque, only through that frame', () => {
    const { agent, post, hear } = mount({ isInline: true })
    const ready = envelope({ type: 'ready', href: 'about:srcdoc', dpr: 1, can: ['area', 'element'] })

    act(() => agent().onLoad())
    expect(post).toHaveBeenCalledWith(envelope({ type: 'hello' }), '*')

    hear(ready, { source: window })
    expect(agent().canPick).toBe(false)
    hear(ready)
    expect(agent().canPick).toBe(true)
  })

  it("should say hello to the page when the frame loads, at the page's origin", () => {
    const { agent, post } = mount()

    act(() => agent().onLoad())

    expect(post).toHaveBeenCalledWith(envelope({ type: 'hello' }), PAGE)
  })

  it('should know the agent is there once it says so, and only from that frame at that origin', () => {
    const { agent, hear } = mount()
    const ready = envelope({ type: 'ready', href: `${PAGE}/login`, dpr: 2, can: ['area'] })

    hear(ready, { origin: 'https://evil.example.com' })
    hear(ready, { source: window })
    expect(agent().isReady).toBe(false)

    hear(ready)
    expect(agent().isReady).toBe(true)
  })

  it('should follow the page as it says where it is, once per address, and forget it when the frame loads again', () => {
    const { agent, hear, onPage } = mount()

    hear(envelope({ type: 'ready', href: `${PAGE}/login`, dpr: 1, can: ['area'] }))
    hear(envelope({ type: 'navigated', href: `${PAGE}/cart` }))
    hear(envelope({ type: 'navigated', href: `${PAGE}/cart` }))
    expect(agent().page.current).toBe(`${PAGE}/cart`)

    act(() => agent().onLoad())

    expect(agent().page.current).toBeNull()
    expect(onPage.mock.calls).toEqual([[`${PAGE}/login`], [`${PAGE}/cart`]])
  })

  it('should ask the page to draw an area and hand back what it sent', async () => {
    const { agent, post, hear } = mount()
    const area = { x: 1, y: 2, width: 3, height: 4 }

    let snipped!: Promise<ArrayBuffer>
    act(() => {
      snipped = agent().snip(area)
    })
    const [message] = post.mock.lastCall!
    const id = (message as { id: string }).id
    hear(envelope({ type: 'snipped', id, png: new ArrayBuffer(5), area }))

    expect((await snipped).byteLength).toBe(5)
    expect(message).toMatchObject({ type: 'snip', area })
  })

  it('should pass on why the page could not draw it', async () => {
    const { agent, post, hear } = mount()

    let snipped!: Promise<ArrayBuffer>
    act(() => {
      snipped = agent().snip({ x: 0, y: 0, width: 1, height: 1 })
    })
    const id = (post.mock.lastCall![0] as { id: string }).id
    hear(envelope({ type: 'failed', id, reason: 'Out of memory' }))

    await expect(snipped).rejects.toThrow('Out of memory')
  })
})
