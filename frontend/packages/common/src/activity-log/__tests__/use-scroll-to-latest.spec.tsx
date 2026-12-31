import { StrictMode } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, fireEvent, render } from '@testing-library/react'
import { useScrollToLatest } from '../use-scroll-to-latest'

function Log({ content, jump = '' }: { content: string; jump?: string }) {
  const ref = useScrollToLatest(content, jump)
  return (
    <div ref={ref} data-testid="log">
      {content}
    </div>
  )
}

/** jsdom lays nothing out: a box 100px tall holding `height`, here as it is before the first draw. */
function sizeEveryLog(height: number) {
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', { configurable: true, get: () => height })
  Object.defineProperty(HTMLElement.prototype, 'clientHeight', { configurable: true, get: () => 100 })
}

/** Runs what was put off to the next frame. */
function nextFrame() {
  act(() => {
    vi.advanceTimersToNextFrame()
  })
}

/** The reader scrolls the log to `top`. */
function scrollTo(log: HTMLElement, top: number) {
  log.scrollTop = top
  fireEvent.scroll(log)
}

describe('useScrollToLatest', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame'] })
    sizeEveryLog(1000)
  })

  afterEach(() => {
    vi.useRealTimers()
    delete (HTMLElement.prototype as { scrollHeight?: number }).scrollHeight
    delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight
  })

  it('should open at the newest line at once', () => {
    const { getByTestId } = render(<Log content="a" />)

    expect(getByTestId('log').scrollTop).toBe(1000)
  })

  it('should open at the newest line again once the last entries are drawn and found taller', () => {
    const { getByTestId } = render(<Log content="a" />)
    sizeEveryLog(1300)

    nextFrame()

    expect(getByTestId('log').scrollTop).toBe(1300)
  })

  it('should follow new lines in the next frame while the reader is at the end', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = getByTestId('log')
    sizeEveryLog(1200)

    rerender(<Log content="a\nb" />)
    expect(log.scrollTop).toBe(1000)
    nextFrame()

    expect(log.scrollTop).toBe(1200)
  })

  it('should scroll once a frame however many lines land in it', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = getByTestId('log')
    const writes = vi.fn()
    let top = log.scrollTop
    Object.defineProperty(log, 'scrollTop', {
      configurable: true,
      get: () => top,
      set: (value: number) => {
        writes(value)
        top = value
      },
    })

    rerender(<Log content="a\nb" />)
    rerender(<Log content="a\nb\nc" />)
    rerender(<Log content="a\nb\nc\nd" />)
    nextFrame()

    expect(writes).toHaveBeenCalledTimes(1)
  })

  it('should follow a log whose length stays the same while its lines change', () => {
    const { getByTestId, rerender } = render(<Log content="aaaa" />)

    rerender(<Log content="bbbb" />)
    nextFrame()

    expect(getByTestId('log').scrollTop).toBe(1000)
  })

  it('should leave the reader where they scrolled up to', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = getByTestId('log')
    scrollTo(log, 200)

    rerender(<Log content="a\nb" />)
    nextFrame()

    expect(log.scrollTop).toBe(200)
  })

  it('should follow again once the reader is back at the end', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = getByTestId('log')
    scrollTo(log, 200)
    scrollTo(log, 890)

    rerender(<Log content="a\nb" />)
    nextFrame()

    expect(log.scrollTop).toBe(1000)
  })

  it('should go to the end when the reader sends something, wherever they were reading', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = getByTestId('log')
    scrollTo(log, 200)

    rerender(<Log content="a\nb" jump="sent-1" />)
    nextFrame()

    expect(log.scrollTop).toBe(1000)
  })

  it('should leave the reader where they were once what they sent has gone through', () => {
    const { getByTestId, rerender } = render(<Log content="a" jump="sent-1" />)
    const log = getByTestId('log')
    scrollTo(log, 200)

    rerender(<Log content="a\nb" jump="" />)
    nextFrame()

    expect(log.scrollTop).toBe(200)
  })

  it('should keep watching the reader when React mounts it twice, as it does in development', () => {
    const { getByTestId, rerender } = render(
      <StrictMode>
        <Log content="a" />
      </StrictMode>,
    )
    const log = getByTestId('log')
    nextFrame()
    scrollTo(log, 200)
    sizeEveryLog(1200)

    rerender(
      <StrictMode>
        <Log content="a\nb" />
      </StrictMode>,
    )
    nextFrame()

    expect(log.scrollTop).toBe(200)
  })

  it('should keep following when the end moves away without the reader scrolling up', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = getByTestId('log')
    nextFrame()
    sizeEveryLog(1300)
    scrollTo(log, 1000)

    rerender(<Log content="a\nb" />)
    nextFrame()

    expect(log.scrollTop).toBe(1300)
  })
})
