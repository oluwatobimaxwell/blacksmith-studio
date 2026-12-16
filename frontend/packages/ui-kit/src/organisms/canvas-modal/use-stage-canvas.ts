import { type RefObject } from 'react'
import { CANVAS_DESIGN_WIDTH, canvasViewportHeight, useCanvasEscape } from '../../atoms/sandbox-frame'
import { useContentBoxSize } from '../../hooks'

/** The windows a canvas can be opened in. `fill` is the stage itself,
 *  the way a page fills a browser tab; the rest are fixed widths, the
 *  way the same page looks in a narrower window. */
export type StageViewport = 'fill' | 'designed' | 'tablet' | 'phone'

export const TABLET_WIDTH = 768
export const PHONE_WIDTH = 390

/** Designs no wider than this open in a window of their own width
 *  rather than filling the stage: a phone screen stretched across a
 *  desktop is not the design anyone drew. */
export const PHONE_DESIGN_MAX_WIDTH = 500

export function defaultStageViewport(designWidth: number): StageViewport {
  return designWidth <= PHONE_DESIGN_MAX_WIDTH ? 'designed' : 'fill'
}

export interface StageWindow {
  /** The document's viewport width in its own pixels — what `100vw`
   *  means to it. */
  viewportWidth: number
  /** Its viewport height, likewise. Always the stage's height at the
   *  current scale, so the window is never taller than the stage and
   *  the page scrolls inside it. */
  viewportHeight: number
  /** The transform applied to that viewport. */
  scale: number
}

/**
 * The window a canvas is laid out in, as a browser would lay it out.
 *
 * A fixed-width window (`designed`, `tablet`, `phone`) is a device: its
 * viewport is that many pixels wide however big the stage is, scaled
 * down only when the stage is narrower — the way device emulation
 * shrinks a phone that does not fit. Zoom magnifies the device, and
 * the stage's own scrolling becomes the pan.
 *
 * `fill` is the browser tab: the viewport is the stage. Zoom here works
 * the way browser zoom does — the CSS viewport narrows and the page
 * reflows into it — so the window keeps filling the stage instead of
 * growing out of it.
 *
 * Height is the stage's height in every mode. The page scrolls inside
 * the frame, as a page does; the stage never grows to fit it.
 */
export function stageWindow(
  stage: { width: number; height: number },
  viewport: StageViewport,
  designWidth: number,
  zoom: number,
): StageWindow {
  const device = deviceWidth(viewport, designWidth)
  const isMeasured = stage.width > 0 && stage.height > 0
  if (device !== null) {
    const fit = isMeasured ? Math.min(1, stage.width / device) : 1
    const scale = fit * zoom
    return {
      viewportWidth: device,
      viewportHeight: heightFor(stage, device, scale, isMeasured),
      scale,
    }
  }
  // Before the stage has a size, the tab is the design width: a
  // sensible page rather than a one-pixel one.
  const width = isMeasured ? stage.width : designWidth
  const viewportWidth = Math.max(1, Math.round(width / zoom))
  return {
    viewportWidth,
    viewportHeight: heightFor(stage, viewportWidth, zoom, isMeasured),
    scale: zoom,
  }
}

function deviceWidth(viewport: StageViewport, designWidth: number): number | null {
  switch (viewport) {
    case 'designed':
      return designWidth
    case 'tablet':
      return TABLET_WIDTH
    case 'phone':
      return PHONE_WIDTH
    default:
      return null
  }
}

function heightFor(stage: { height: number }, viewportWidth: number, scale: number, isMeasured: boolean): number {
  if (!isMeasured) return canvasViewportHeight(viewportWidth)
  return Math.max(1, Math.round(stage.height / scale))
}

export interface UseStageCanvasOptions {
  designWidth?: number
  viewport: StageViewport
  zoom: number
  /** Called when the reader presses Escape while the canvas has focus,
   *  which is where their keystrokes go once they have clicked into it. */
  onEscape?: () => void
}

/**
 * The window for one canvas on the stage, measured live. Escape is
 * wired up here too, since this already owns the frame's side of the
 * conversation.
 */
export function useStageCanvas(
  containerRef: RefObject<HTMLElement | null>,
  frameRef: RefObject<HTMLIFrameElement | null>,
  { designWidth = CANVAS_DESIGN_WIDTH, viewport, zoom, onEscape }: UseStageCanvasOptions,
): StageWindow {
  const stage = useContentBoxSize(containerRef)
  useCanvasEscape(frameRef, onEscape)
  return stageWindow(stage, viewport, designWidth, zoom)
}
