import { describe, expect, it } from 'vitest'
import { fireEvent, render } from '@testing-library/react'
import { useFollowLatest } from '../hooks/use-follow-latest'

function Log({ content }: { content: string }) {
  const ref = useFollowLatest(content)
  return (
    <div ref={ref} data-testid="log">
      {content}
    </div>
  )
}

/** jsdom lays nothing out: a box 100px tall holding 1000px. */
function sized(node: HTMLElement) {
  Object.defineProperty(node, 'scrollHeight', { configurable: true, value: 1000 })
  Object.defineProperty(node, 'clientHeight', { configurable: true, value: 100 })
  return node
}

describe('useFollowLatest', () => {
  it('should follow new lines while the reader is at the end', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = sized(getByTestId('log'))

    rerender(<Log content="a\nb" />)

    expect(log.scrollTop).toBe(1000)
  })

  it('should follow a log whose length stays the same while its lines change', () => {
    const { getByTestId, rerender } = render(<Log content="aaaa" />)
    const log = sized(getByTestId('log'))
    log.scrollTop = 0

    rerender(<Log content="bbbb" />)

    expect(log.scrollTop).toBe(1000)
  })

  it('should leave the reader where they scrolled up to', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = sized(getByTestId('log'))
    log.scrollTop = 200
    fireEvent.scroll(log)

    rerender(<Log content="a\nb" />)

    expect(log.scrollTop).toBe(200)
  })

  it('should follow again once the reader is back at the end', () => {
    const { getByTestId, rerender } = render(<Log content="a" />)
    const log = sized(getByTestId('log'))
    log.scrollTop = 200
    fireEvent.scroll(log)
    log.scrollTop = 890
    fireEvent.scroll(log)

    rerender(<Log content="a\nb" />)

    expect(log.scrollTop).toBe(1000)
  })
})
