import type { PickedElement, SnipArea } from '@blacksmith/snip-agent/protocol'

/** A box on screen, in CSS pixels from the viewport's corner. */
export interface ScreenBox {
  left: number
  top: number
  width: number
  height: number
}

/** One frame of the tab as a source took it, and the box on screen that frame shows. */
export interface CapturedFrame {
  canvas: HTMLCanvasElement
  box: ScreenBox
}

/** A way of taking a picture of what is on screen behind an element: the frame, and the part chosen of it. The
 *  capture sources ask the browser to share the tab and take the whole frame; a script in the framed page draws the
 *  part itself, with no prompt. */
export interface SnipSource {
  kind: 'frame-script' | 'element' | 'region' | 'tab'
  capture: (target: Element, selection: ScreenBox) => Promise<CapturedFrame>
}

/** An element the reviewer picked on the framed page: drawn as it is on screen, and described. */
export interface FramePick {
  png: ArrayBuffer
  element: PickedElement
  /** Where the element sits in the page's viewport. */
  area: SnipArea
}

/** The snip agent in a framed page as a snip source needs it: there or not, and drawing an area of its viewport. */
export interface FrameSnipper {
  isReady: boolean
  snip: (area: { x: number; y: number; width: number; height: number }) => Promise<ArrayBuffer>
}

/** The snip agent in a framed page, when it has said it is there: it draws an area of the page's viewport, and lets
 *  the reviewer pick an element when it can. */
export interface FrameAgentLink extends FrameSnipper {
  canPick: boolean
  pick: () => Promise<FramePick>
  unpick: () => void
}
