import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@blacksmith/test-utils'
import { CanvasStage } from './canvas-stage'
import type { StageViewport } from './use-stage-canvas'

const HTML = '<svg viewBox="0 0 10 10"><rect width="5" height="5"/></svg>'

interface StageProps {
  designWidth?: number
  viewport?: StageViewport
  generation?: number
  onWindowChange?: (window: unknown) => void
}

function element(props: StageProps = {}) {
  return (
    <CanvasStage
      html={HTML}
      title="Service topology"
      designWidth={props.designWidth}
      viewport={props.viewport ?? 'fill'}
      generation={props.generation}
      onWindowChange={props.onWindowChange}
    />
  )
}

function stage(props: StageProps = {}) {
  return render(element(props))
}

function frame(): HTMLElement {
  return screen.getByTitle('Service topology')
}

/** The box that holds the document at its own viewport size, before
 *  the transform. */
function viewportBox(): HTMLElement {
  return frame().parentElement!
}

/** The window on the stage: the viewport's scaled footprint. */
function windowBox(): HTMLElement {
  return viewportBox().parentElement!
}

function hasScrollingAncestor(el: HTMLElement | null): boolean {
  while (el) {
    if (getComputedStyle(el).overflow === 'auto') return true
    el = el.parentElement
  }
  return false
}

describe('CanvasStage', () => {
  it('should keep the canvas interactive at any scale', () => {
    /* A transform is a purely visual scale — the browser still hit-
     * tests the real element underneath, so the canvas stays clickable
     * shrunk down. This just pins that the frame renders unbroken. */
    stage()
    expect(frame().tagName).toBe('IFRAME')
    expect(frame().getAttribute('srcdoc')).toContain(HTML)
  })

  it('should let the page scroll inside the frame, as a page does', () => {
    // The frame is a viewport, never grown to fit the document. What
    // is past the fold is a scroll away inside the page itself.
    stage()
    expect(frame().getAttribute('scrolling')).toBe('auto')
  })

  it('should offer a scrollable container as a fallback for the fit gap', () => {
    /* The window is sized off a measured stage, so there is a brief
     * window (first mount, or mid-resize) before the two agree.
     * Content must stay reachable through that window rather than
     * being clipped. */
    stage()
    expect(hasScrollingAncestor(frame())).toBe(true)
  })
})

describe('CanvasStage · window', () => {
  it('should lay the page out at the width of the window it is given', () => {
    stage({ viewport: 'phone' })

    expect(viewportBox().style.width).toBe('390px')
  })

  it('should lay a tab out at the design width until the stage is measured', () => {
    stage({ viewport: 'fill', designWidth: 1200 })

    expect(viewportBox().style.width).toBe('1200px')
  })

  it('should report the window the page sees', () => {
    const onWindowChange = vi.fn()

    stage({ viewport: 'phone', onWindowChange })

    expect(onWindowChange).toHaveBeenLastCalledWith(expect.objectContaining({ viewportWidth: 390, scale: 1 }))
  })

  it('should start the document again when told to', () => {
    // The way out for a reader who has typed a form into a corner.
    const { rerender } = stage({ generation: 0 })
    const before = frame()

    rerender(element({ generation: 1 }))

    expect(frame()).not.toBe(before)
    expect(frame().getAttribute('srcdoc')).toContain(HTML)
  })
})

describe('CanvasStage · zoom', () => {
  it('should open at the size the page fits into', () => {
    // Fit is where the reader starts: the page as a page, no decisions
    // asked of them before they have seen it.
    stage()

    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('should magnify the page on zooming in', async () => {
    // The reason this exists: small print on a mock-up, unreadable at
    // the size it happened to open at.
    const { user } = stage()

    await user.click(screen.getByRole('button', { name: 'Zoom in' }))

    expect(screen.getByText('125%')).toBeInTheDocument()
    expect(viewportBox().style.transform).toContain('scale(1.25)')
  })

  it('should zoom a tab by narrowing the page, not growing the window', async () => {
    // Browser zoom: the page reflows into a narrower viewport and the
    // window keeps filling the stage.
    const { user } = stage({ designWidth: 1200 })
    const before = windowBox().style.width

    await user.click(screen.getByRole('button', { name: 'Zoom in' }))

    expect(windowBox().style.width).toBe(before)
    expect(viewportBox().style.width).toBe('960px')
  })

  it('should magnify a device rather than reflow it', async () => {
    const { user } = stage({ viewport: 'phone' })

    await user.click(screen.getByRole('button', { name: 'Zoom in' }))

    expect(viewportBox().style.width).toBe('390px')
    expect(windowBox().style.width).toBe(`${Math.round(390 * 1.25)}px`)
  })

  it('should go back to the fitted size in one press', async () => {
    // Anyone lost inside a 4x diagram is looking for the way out, and
    // the readout is the control that gives it.
    const { user } = stage()
    await user.click(screen.getByRole('button', { name: 'Zoom in' }))

    await user.click(screen.getByRole('button', { name: 'Fit to screen' }))

    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('should start a new window unzoomed', async () => {
    const { user, rerender } = stage({ viewport: 'fill' })
    await user.click(screen.getByRole('button', { name: 'Zoom in' }))

    rerender(element({ viewport: 'tablet' }))

    expect(screen.getByText('100%')).toBeInTheDocument()
  })

  it('should refuse to zoom past its own limits', async () => {
    const { user } = stage()
    const zoomIn = screen.getByRole('button', { name: 'Zoom in' })

    // 1.25^7 passes 4, so the ceiling is reached well inside this.
    for (let i = 0; i < 8; i += 1) await user.click(zoomIn)

    expect(screen.getByText('400%')).toBeInTheDocument()
    expect(zoomIn).toBeDisabled()
  })

  it('should keep a magnified device pannable', () => {
    // Zoom without pan strands the reader on whichever corner the
    // window happened to be anchored at — the stage's own scrolling
    // is what makes magnification usable.
    stage({ viewport: 'phone' })

    expect(hasScrollingAncestor(windowBox())).toBe(true)
  })
})
