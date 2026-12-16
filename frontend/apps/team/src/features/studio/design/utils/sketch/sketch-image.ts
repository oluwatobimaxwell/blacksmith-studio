import { canvasPng } from './canvas-png'
import { paintSketch } from './paint-sketch'
import type { Sketch } from './sketch-types'

/** An image, loaded and ready to draw. */
export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('The screenshot could not be opened.'))
    image.src = src
  })
}

/** A stored screenshot as a local address, so a canvas may read it. Fetched fresh: a copy the browser cached without
 *  cross-origin headers would leave the canvas unreadable. */
export async function localCopy(url: string): Promise<string> {
  const response = await fetch(url, { mode: 'cors', cache: 'no-store' })
  if (!response.ok) throw new Error('The screenshot could not be opened.')
  return URL.createObjectURL(await response.blob())
}

/** The screenshot with the drawing burned in, as a PNG. */
async function flattenSketch(src: string, sketch: Sketch): Promise<Blob> {
  const image = await loadImage(src)
  const canvas = document.createElement('canvas')
  canvas.width = sketch.width
  canvas.height = sketch.height
  const context = canvas.getContext('2d')
  if (!context) throw new Error('This browser cannot draw the picture.')
  context.drawImage(image, 0, 0, sketch.width, sketch.height)
  paintSketch(context, sketch)
  return canvasPng(canvas)
}

/** The flattened picture as a file to upload. */
export async function drawnPictureFile(src: string, sketch: Sketch): Promise<File> {
  return new File([await flattenSketch(src, sketch)], 'drawing.png', { type: 'image/png' })
}
