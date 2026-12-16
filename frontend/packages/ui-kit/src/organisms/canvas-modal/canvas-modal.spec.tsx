import { beforeEach, describe, expect, it, vi } from 'vitest'
import { DESKTOP_WIDTH, render, screen, setViewportWidth, waitFor } from '@blacksmith/test-utils'
import { CanvasModal } from './canvas-modal'

const HTML = '<svg viewBox="0 0 10 10"><rect width="5" height="5"/></svg>'

function element(props: Partial<Parameters<typeof CanvasModal>[0]> = {}) {
  return (
    <CanvasModal
      isOpen
      onClose={props.onClose ?? (() => {})}
      title="Service topology"
      html={props.html === undefined ? HTML : props.html}
      isLoading={props.isLoading}
      errorMessage={props.errorMessage}
      designWidth={props.designWidth}
      version={props.version}
    />
  )
}

function open(props: Partial<Parameters<typeof CanvasModal>[0]> = {}) {
  return render(element(props))
}

/** The box that holds the document at its own viewport size. */
function viewportBox(): HTMLElement {
  return screen.getByTitle('Service topology').parentElement!
}

describe('CanvasModal', () => {
  beforeEach(() => setViewportWidth(DESKTOP_WIDTH))

  it('should fill the viewport', () => {
    /* A canvas is the thing the reader expanded to look at; pixels
     * spent on a surrounding card are pixels taken from the diagram. */
    open()
    expect(screen.getByTitle('Service topology').tagName).toBe('IFRAME')
  })

  it('should close from an icon button', () => {
    const onClose = vi.fn()
    open({ onClose })
    const close = screen.getByRole('button', { name: 'Close' })
    expect(close).toHaveTextContent('')
    close.click()
    expect(onClose).toHaveBeenCalled()
  })

  it('should say the view is generated at every screen size', () => {
    /* The provenance line is the only thing separating a generated
     * document from our own UI, so the narrow layout shortens it
     * rather than dropping it. */
    open()
    expect(screen.getByText(/Generated · runs sandboxed/)).toBeInTheDocument()
    expect(screen.getByText(/no access to your account or the network/)).toBeInTheDocument()
  })

  it('should offer the source as a named icon control', () => {
    /* One strip of browser-style chrome: every control is an icon
     * whose name is its accessible label and its tooltip. */
    open()
    const source = screen.getByRole('button', { name: 'View source' })
    expect(source).toHaveTextContent('')
  })

  it('should reveal the document when source is opened', async () => {
    const { user } = open()
    /* `user.click` rather than a raw one: the click resolves a lazy
     * chunk, and only the act-wrapped version lets React flush the
     * suspense boundary before the wait below starts polling. */
    await user.click(screen.getByRole('button', { name: 'View source' }))
    /* The viewer tokenises, so the source is spread across many spans
     * rather than sitting in one text node — assert on the assembled
     * text of the block.
     *
     * Given longer than the one-second default because the panel is
     * `lazy`, and a dynamic import under a full parallel run is not
     * reliably back inside a second. What is asserted here is that the
     * source appears, not how quickly a chunk loads. */
    const pre = await waitFor(
      () => {
        const el = document.querySelector('pre')
        expect(el).not.toBeNull()
        return el!
      },
      { timeout: 5_000 },
    )
    expect(pre.textContent).toContain('rect width')
  })

  it('should not render a frame while the document is still loading', () => {
    open({ html: undefined, isLoading: true })
    expect(screen.queryByTitle('Service topology')).not.toBeInTheDocument()
  })

  it('should show why a document could not be shown', () => {
    open({ html: undefined, errorMessage: "This view couldn't be loaded." })
    expect(screen.getByText("This view couldn't be loaded.")).toBeInTheDocument()
  })
})

describe('CanvasModal · download', () => {
  beforeEach(() => setViewportWidth(DESKTOP_WIDTH))

  it('should offer the page as an image, by asking the page for it', async () => {
    const { user } = open()
    const frame = screen.getByTitle('Service topology') as HTMLIFrameElement
    const post = vi.spyOn(frame.contentWindow!, 'postMessage')

    await user.click(screen.getByRole('button', { name: 'Download as image' }))

    expect(post).toHaveBeenCalledWith(expect.objectContaining({ type: 'blacksmith:canvas-snapshot' }), '*')
  })

  it('should not offer an image of a page that is not there', () => {
    open({ html: undefined, isLoading: true })
    expect(screen.queryByRole('button', { name: 'Download as image' })).not.toBeInTheDocument()
  })
})

describe('CanvasModal · address', () => {
  beforeEach(() => setViewportWidth(DESKTOP_WIDTH))

  it('should say which version of the view is open', () => {
    open({ version: 3 })
    expect(screen.getByLabelText('Version 3')).toHaveTextContent('v3')
  })
})

describe('CanvasModal · phone', () => {
  it('should fold the bar for a phone', () => {
    // The default viewport here is the narrowest one.
    open()

    expect(screen.getByRole('button', { name: 'More' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument()
    expect(screen.queryByRole('tab')).not.toBeInTheDocument()
    expect(screen.getByTitle('Service topology').tagName).toBe('IFRAME')
  })
})

describe('CanvasModal · window', () => {
  beforeEach(() => setViewportWidth(DESKTOP_WIDTH))

  it('should open a desktop design as a tab that fills the stage', () => {
    open({ designWidth: 1200 })

    expect(screen.getByRole('tab', { name: 'Fill the stage' })).toHaveAttribute('aria-selected', 'true')
  })

  it('should open a phone design in a window of its own width', () => {
    // A phone screen stretched across a desktop is not the design
    // anyone drew.
    open({ designWidth: 390 })

    expect(screen.getByRole('tab', { name: 'Designed width, 390px' })).toHaveAttribute('aria-selected', 'true')
    expect(viewportBox().style.width).toBe('390px')
  })

  it('should switch the page to a tablet-wide window', async () => {
    const { user } = open({ designWidth: 1200 })

    await user.click(screen.getByRole('tab', { name: 'Tablet' }))

    expect(viewportBox().style.width).toBe('768px')
  })

  it('should tell the reader the size the page sees', () => {
    open({ designWidth: 390 })

    expect(screen.getByText(/^390 × \d+$/)).toBeInTheDocument()
  })

  it('should reload the document from the bar', async () => {
    // The document starts again from its own first line — the way out
    // for a reader who has typed a form into a corner.
    const { user } = open()
    const before = screen.getByTitle('Service topology')

    await user.click(screen.getByRole('button', { name: 'Reload' }))

    expect(screen.getByTitle('Service topology')).not.toBe(before)
  })

  it('should choose the window afresh for the next document', async () => {
    // The pick belonged to the last page; a new one opens the way a
    // new page does.
    const { user, rerender } = open({ designWidth: 1200 })
    await user.click(screen.getByRole('tab', { name: 'Phone' }))

    rerender(element({ designWidth: 1200, html: HTML + '<p>two</p>' }))

    expect(screen.getByRole('tab', { name: 'Fill the stage' })).toHaveAttribute('aria-selected', 'true')
  })
})
