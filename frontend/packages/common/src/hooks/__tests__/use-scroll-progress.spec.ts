import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { createRef } from 'react'
import { useScrollProgress } from '../use-scroll-progress'

/** Stand-in for the board track. jsdom does no layout, so the three
 *  scroll metrics are set by hand. */
function makeTrack({ scrollWidth = 1000, clientWidth = 400 }: { scrollWidth?: number; clientWidth?: number } = {}) {
  const el = document.createElement('div')
  Object.defineProperty(el, 'scrollWidth', { value: scrollWidth, writable: true })
  Object.defineProperty(el, 'clientWidth', { value: clientWidth, writable: true })
  el.scrollLeft = 0
  document.body.appendChild(el)
  return el
}

let frames: FrameRequestCallback[] = []

function flushFrames() {
  const queued = frames
  frames = []
  for (const cb of queued) cb(0)
}

describe('useScrollProgress', () => {
  beforeEach(() => {
    frames = []
    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      frames.push(cb)
      return frames.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => {})
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      },
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    document.body.innerHTML = ''
  })

  function mount(track: HTMLElement) {
    const trackRef = createRef<HTMLElement>() as React.RefObject<HTMLElement | null>
    ;(trackRef as { current: HTMLElement | null }).current = track
    const view = renderHook(() => useScrollProgress(trackRef))
    const thumb = document.createElement('div')
    ;(view.result.current as { current: HTMLDivElement | null }).current = thumb
    return { view, thumb }
  }

  it('should park the thumb at the start when nothing is scrolled', () => {
    const track = makeTrack()
    const { thumb } = mount(track)

    track.dispatchEvent(new Event('scroll'))
    flushFrames()

    expect(thumb.style.transform).toBe('translateX(0%)')
  })

  it('should run the thumb to the end of the rail at full scroll', () => {
    // The thumb is 45% of the rail, so at the end it must have moved
    // the other 55% — which in its own widths is 122.22%. Getting this
    // wrong leaves it stopping short or running past the rail.
    const track = makeTrack({ scrollWidth: 1000, clientWidth: 400 })
    const { thumb } = mount(track)

    track.scrollLeft = 600
    track.dispatchEvent(new Event('scroll'))
    flushFrames()

    expect(thumb.style.transform).toBe('translateX(122.22222222222223%)')
  })

  it('should sit halfway at half scroll', () => {
    const track = makeTrack({ scrollWidth: 1000, clientWidth: 400 })
    const { thumb } = mount(track)

    track.scrollLeft = 300
    track.dispatchEvent(new Event('scroll'))
    flushFrames()

    expect(thumb.style.transform).toBe('translateX(61.111111111111114%)')
  })

  it('should write once per frame however many scroll events fire', () => {
    // The reason this hook exists. Scroll fires far faster than the
    // screen repaints, and the first version of this indicator held
    // position in React state — so a single swipe re-rendered the
    // whole board, drag context and every card, for its duration.
    const track = makeTrack()
    mount(track)
    frames = []

    for (let i = 0; i < 20; i++) {
      track.scrollLeft = i * 10
      track.dispatchEvent(new Event('scroll'))
    }

    expect(frames).toHaveLength(1)
  })

  it('should not divide by zero when the track does not overflow', () => {
    const track = makeTrack({ scrollWidth: 400, clientWidth: 400 })
    const { thumb } = mount(track)

    track.dispatchEvent(new Event('scroll'))
    flushFrames()

    expect(thumb.style.transform).toBe('translateX(0%)')
  })

  it('should clamp rubber-band overscroll to the rail', () => {
    // Momentum scrolling on macOS reports scrollLeft past the maximum.
    const track = makeTrack({ scrollWidth: 1000, clientWidth: 400 })
    const { thumb } = mount(track)

    track.scrollLeft = 900
    track.dispatchEvent(new Event('scroll'))
    flushFrames()

    expect(thumb.style.transform).toBe('translateX(122.22222222222223%)')
  })

  it('should stop listening once unmounted', () => {
    const track = makeTrack()
    const remove = vi.spyOn(track, 'removeEventListener')
    const { view } = mount(track)

    view.unmount()

    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function))
  })
})
