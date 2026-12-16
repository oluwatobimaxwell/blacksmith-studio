import type { CapturedFrame, ScreenBox } from './snip-types'
import { pngFile } from './tab-stream'

/** The part of a box inside another, or null when they do not meet. */
export function overlap(a: ScreenBox, b: ScreenBox): ScreenBox | null {
  const left = Math.max(a.left, b.left)
  const top = Math.max(a.top, b.top)
  const right = Math.min(a.left + a.width, b.left + b.width)
  const bottom = Math.min(a.top + a.height, b.top + b.height)
  return right > left && bottom > top ? { left, top, width: right - left, height: bottom - top } : null
}

/** Where a box on screen falls in a captured frame, in the frame's pixels: the frame shows `frame.box` at its own
 *  density, which is the screen's, or less when the browser scaled the capture down. */
export function framePixels(
  frame: Pick<CapturedFrame, 'box'> & { width: number; height: number },
  selection: ScreenBox,
) {
  const scaleX = frame.width / frame.box.width
  const scaleY = frame.height / frame.box.height
  return {
    x: Math.round((selection.left - frame.box.left) * scaleX),
    y: Math.round((selection.top - frame.box.top) * scaleY),
    w: Math.round(selection.width * scaleX),
    h: Math.round(selection.height * scaleY),
  }
}

/** The selection cut from the frame as a PNG, kept to the part the frame shows. */
export async function cropFrame(frame: CapturedFrame, selection: ScreenBox): Promise<File> {
  const inside = overlap(frame.box, selection)
  if (!inside) throw new Error('The snip is outside the page.')
  const { x, y, w, h } = framePixels({ box: frame.box, width: frame.canvas.width, height: frame.canvas.height }, inside)
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.drawImage(frame.canvas, x, y, w, h, 0, 0, w, h)
  return pngFile(canvas, 'snip.png')
}
