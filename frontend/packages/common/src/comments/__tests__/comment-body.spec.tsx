/**
 * A long comment, folded.
 *
 * A thread is read by scanning it, and one comment that runs to a
 * screen and a half pushes everything after it out of sight. So a
 * long one is clamped and opens on request — and a short one, which
 * is most of them, is left alone and carries no control at all.
 *
 * Height is measured rather than counted from the characters: a code
 * block, a table and a paragraph of the same length are not the same
 * height on screen. jsdom reports zero for everything, so the tests
 * say what `scrollHeight` would have been.
 */
import { afterEach, describe, expect, it, vi } from 'vitest'
import userEvent from '@testing-library/user-event'
import { render, screen, waitFor } from '@blacksmith/test-utils'
import { CommentBody } from '../components/comment-body'
import { COLLAPSED_HEIGHT } from '../../hooks/use-collapsed-body'

/** jsdom lays nothing out, so every element measures zero. This is
 *  the one measurement the component asks for. */
function measureEveryElementAt(height: number) {
  const descriptor = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollHeight')
  Object.defineProperty(HTMLElement.prototype, 'scrollHeight', {
    configurable: true,
    get: () => height,
  })
  return () => {
    if (descriptor) {
      Object.defineProperty(HTMLElement.prototype, 'scrollHeight', descriptor)
    }
  }
}

let restore = () => {}

afterEach(() => {
  restore()
  vi.restoreAllMocks()
})

describe('CommentBody', () => {
  it('should leave a short comment alone', async () => {
    restore = measureEveryElementAt(COLLAPSED_HEIGHT - 40)
    render(<CommentBody body="Looks good to me." />)

    expect(await screen.findByText('Looks good to me.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /show more/i })).not.toBeInTheDocument()
  })

  it('should fold a long one and offer to open it', async () => {
    restore = measureEveryElementAt(COLLAPSED_HEIGHT + 400)
    render(<CommentBody body="A very long explanation." />)

    const open = await screen.findByRole('button', { name: /show more/i })
    await userEvent.click(open)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /show less/i })).toBeInTheDocument()
    })
  })

  it('should keep the whole comment in the page while folded', async () => {
    // Clamped, not truncated. The text stays where a reader can find
    // it with the browser's own search, and where a screen reader
    // reads it without pressing anything.
    restore = measureEveryElementAt(COLLAPSED_HEIGHT + 400)
    render(<CommentBody body="The bit that would be cut off." />)

    expect(await screen.findByText('The bit that would be cut off.')).toBeInTheDocument()
  })
})
