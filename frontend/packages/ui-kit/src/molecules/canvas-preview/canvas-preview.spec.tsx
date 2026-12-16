import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { CanvasPreview, MIN_PREVIEW_HEIGHT } from './canvas-preview'

const HTML = '<svg viewBox="0 0 10 10"><rect width="5" height="5"/></svg>'

function preview(props: Partial<Parameters<typeof CanvasPreview>[0]> = {}) {
  return render(
    <CanvasPreview
      title="Service topology"
      html={props.html}
      onExpand={props.onExpand ?? (() => {})}
      isLoading={props.isLoading}
      hasError={props.hasError}
      summary={props.summary}
      height={props.height}
      version={props.version}
    />,
  )
}

/** The box that reserves the canvas's space, whose height is the
 *  thing under test. Above the frame sit the scaled box carrying the
 *  canvas's natural height and the box that centres it; the reserved
 *  space is the one above those. */
function frameBox(): HTMLElement {
  // The outermost ancestor carrying an inline height: the inner boxes
  // carry the canvas's *natural* height, this one carries the space
  // reserved for it.
  let el = screen.getByTitle('Service topology').parentElement
  let reserved: HTMLElement | null = null
  while (el) {
    if (el.style.height) reserved = el
    el = el.parentElement
  }
  return reserved!
}

describe('CanvasPreview', () => {
  it('should mark a later version, and only a later one', () => {
    // "v1" on every view would be noise until there is a second.
    const { unmount } = preview({ html: HTML, version: 2 })
    expect(screen.getByLabelText('Version 2')).toHaveTextContent('v2')
    unmount()

    preview({ html: HTML, version: 1 })
    expect(screen.queryByLabelText(/Version/)).not.toBeInTheDocument()
  })

  it('should keep the frame in place while the document is still coming', () => {
    /* The regression this exists for: returning a bare skeleton while
     * waiting left the measured container unrendered, so the scale was
     * never measured. The canvas then arrived laid out at its full
     * design width inside a narrower bubble, and the right-hand side of
     * every diagram was cut off. The chrome staying put is what keeps
     * the measurement alive across the transition. */
    preview({ html: undefined })
    expect(screen.getByText(/Service topology · generated, runs sandboxed/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Expand' })).toBeInTheDocument()
  })

  it('should not run a document it has not been given', () => {
    preview({ html: undefined })
    expect(screen.queryByTitle('Service topology')).not.toBeInTheDocument()
  })

  it('should run the canvas once the document arrives', () => {
    preview({ html: HTML })
    expect(screen.getByTitle('Service topology').tagName).toBe('IFRAME')
  })

  it('should sit in exactly the height it is given', () => {
    // A window of a known size, so the ticket around it does not
    // reflow as canvases of different shapes load into it.
    preview({ html: HTML, height: 640 })

    expect(frameBox().style.height).toBe('640px')
  })

  it('should keep that height for a canvas smaller than it', () => {
    preview({ html: HTML, height: 640 })

    expect(frameBox().style.height).toBe('640px')
  })

  it('should keep a window it is given below the floor as it is', () => {
    // The floor is for a preview sizing itself. A caller that asked
    // for a height asked for that height.
    preview({ html: HTML, height: 320 })

    expect(frameBox().style.height).toBe('320px')
  })

  it('should never stand shorter than the floor when sizing itself', () => {
    // The message bubble, where the canvas is the message. A short
    // diagram or a wide dashboard scaled to fit would otherwise be a
    // strip the reader has to expand to make out.
    preview({ html: HTML })

    expect(parseInt(frameBox().style.height, 10)).toBeGreaterThanOrEqual(MIN_PREVIEW_HEIGHT)
  })

  it('should lay the document out tall enough to fill the floor', () => {
    // The document fills its window with its own page rather than
    // sitting in a band of the bubble's surface.
    preview({ html: HTML })

    const frame = screen.getByTitle('Service topology')
    const scaled = frame.parentElement as HTMLElement
    expect(parseInt(scaled.style.height, 10)).toBeGreaterThanOrEqual(MIN_PREVIEW_HEIGHT)
  })

  it('should expand from the canvas itself, not only the button', async () => {
    // A picture is a thing people click, and an iframe swallows the
    // click silently — so the obvious target used to do nothing and
    // the only one that worked was a button in the chrome.
    const onExpand = vi.fn()
    const { user } = preview({ html: HTML, onExpand })

    await user.click(screen.getByRole('button', { name: 'Expand Service topology' }))

    expect(onExpand).toHaveBeenCalledTimes(1)
  })

  it('should label the header control without spelling it out', () => {
    // A square icon, so the chrome stays a strip rather than a toolbar.
    preview({ html: HTML })

    const expand = screen.getByRole('button', { name: 'Expand' })
    expect(expand).toBeInTheDocument()
    expect(expand.textContent).toBe('')
  })

  it('should carry zoom over the canvas', () => {
    // Reading a detail should not always cost a trip to the expanded
    // view. Hidden until hover — that reveal is CSS, so what is
    // testable here is that the controls are on the preview at all.
    preview({ html: HTML })

    expect(screen.getByRole('button', { name: 'Zoom in' })).toBeInTheDocument()
  })

  it('should fall back to the card when the document cannot be had', () => {
    /* A turn still has to read as "there was a view here" rather than
     * as a hole. */
    preview({ html: undefined, hasError: true, summary: 'How it fits' })
    expect(screen.getByText('How it fits')).toBeInTheDocument()
    expect(screen.queryByTitle('Service topology')).not.toBeInTheDocument()
  })

  it('should expand from the header while still loading', () => {
    // Exact name: the canvas overlay carries "Expand <title>", so a
    // loose matcher would find two targets once a document is there.
    const onExpand = vi.fn()
    preview({ html: undefined, onExpand })
    screen.getByRole('button', { name: 'Expand' }).click()
    expect(onExpand).toHaveBeenCalled()
  })
})
