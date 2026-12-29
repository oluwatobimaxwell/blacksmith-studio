import { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { render } from '@testing-library/react'
import { useKeepPlaceAbove } from '../hooks/use-keep-place-above'

/** Each entry is 100px tall, stacked from the top of the chat's content. */
const ENTRY_PX = 100

function Chat({ ids }: { ids: string[] }) {
  const scroller = useRef<HTMLDivElement>(null)
  useKeepPlaceAbove(scroller, ids[0])
  return (
    <div ref={scroller} data-testid="chat">
      {ids.map((id) => (
        <div key={id} data-entry-id={id} />
      ))}
    </div>
  )
}

/** jsdom lays nothing out: an entry sits where its place in the chat puts it, less how far the chat is scrolled. */
function whereDrawn(this: HTMLElement): DOMRect {
  if (!this.dataset.entryId || !this.parentElement) return { top: 0 } as DOMRect
  const index = [...this.parentElement.children].indexOf(this)
  return { top: index * ENTRY_PX - this.parentElement.scrollTop } as DOMRect
}

describe('useKeepPlaceAbove', () => {
  const drawn = HTMLElement.prototype.getBoundingClientRect

  beforeEach(() => {
    HTMLElement.prototype.getBoundingClientRect = whereDrawn
  })

  afterEach(() => {
    HTMLElement.prototype.getBoundingClientRect = drawn
  })

  it('should move the chat down by what earlier messages added above, keeping the reader on the same one', () => {
    const { getByTestId, rerender } = render(<Chat ids={['c', 'd']} />)

    rerender(<Chat ids={['a', 'b', 'c', 'd']} />)

    expect(getByTestId('chat').scrollTop).toBe(2 * ENTRY_PX)
  })

  it('should leave the chat where it is when something lands below', () => {
    const { getByTestId, rerender } = render(<Chat ids={['a', 'b']} />)
    const chat = getByTestId('chat')
    chat.scrollTop = 40

    rerender(<Chat ids={['a', 'b', 'c']} />)

    expect(chat.scrollTop).toBe(40)
  })

  it('should not move the reader up when the first message moved up, as nothing landed above it', () => {
    const { getByTestId, rerender } = render(<Chat ids={['a', 'b', 'c', 'd']} />)
    const chat = getByTestId('chat')

    rerender(<Chat ids={['b', 'c', 'd']} />)

    expect(chat.scrollTop).toBe(0)
  })
})
