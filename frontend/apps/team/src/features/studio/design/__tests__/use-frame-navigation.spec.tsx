import { describe, expect, it, vi } from 'vitest'
import { render } from '@testing-library/react'
import { createRef, type MutableRefObject } from 'react'
import type { FrameAgent } from '../hooks/use-frame-agent'
import { useFrameNavigation } from '../hooks/use-frame-navigation'

const PAGE = 'https://staging.example.com'

function mount() {
  const agent = {
    frame: createRef<HTMLIFrameElement>(),
    page: { current: null } as MutableRefObject<string | null>,
  } as FrameAgent
  function Frame({ address }: { address: string }) {
    const src = useFrameNavigation(agent, address)
    return <iframe title="page" ref={agent.frame} src={src} />
  }
  const view = render(<Frame address={`${PAGE}/`} />)
  return {
    agent,
    show: (address: string) => view.rerender(<Frame address={address} />),
    src: () => agent.frame.current!.getAttribute('src'),
  }
}

describe('useFrameNavigation', () => {
  it('should take the frame to an address opened from the bar or a note', () => {
    const frame = mount()

    frame.show(`${PAGE}/cart`)

    expect(frame.src()).toBe(`${PAGE}/cart`)
  })

  it('should leave the frame where it is when the address only follows the page', () => {
    const frame = mount()

    frame.agent.page.current = `${PAGE}/cart`
    frame.show(`${PAGE}/cart`)

    expect(frame.src()).toBe(`${PAGE}/`)
  })

  it('should take the frame back to the first page opened, once it has followed the page away', () => {
    const frame = mount()
    frame.agent.page.current = `${PAGE}/cart`
    frame.show(`${PAGE}/cart`)

    const navigate = vi.spyOn(frame.agent.frame.current!, 'src', 'set')

    frame.show(`${PAGE}/`)

    expect(navigate).toHaveBeenCalledWith(`${PAGE}/`)
  })
})
