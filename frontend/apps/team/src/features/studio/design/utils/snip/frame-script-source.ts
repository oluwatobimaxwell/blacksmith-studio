import { overlap } from './crop-frame'
import { frameContentBox } from './frame-content-box'
import type { FrameSnipper, SnipSource } from './snip-types'

/** A PNG on a canvas, to be cut like any captured frame. */
async function pngCanvas(png: ArrayBuffer): Promise<HTMLCanvasElement> {
  const bitmap = await createImageBitmap(new Blob([png], { type: 'image/png' }))
  const canvas = document.createElement('canvas')
  canvas.width = bitmap.width
  canvas.height = bitmap.height
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
  bitmap.close()
  return canvas
}

/** The snip agent in the framed page draws the part chosen from its own DOM: exact, and no prompt. The part is sent
 *  in the page's viewport pixels and comes back as exactly that part. */
export function frameScriptSource(agent: FrameSnipper): SnipSource {
  return {
    kind: 'frame-script',
    capture: async (target, selection) => {
      const viewport = frameContentBox(target)
      const part = overlap(viewport, selection)
      if (!part) throw new Error('The snip is outside the page.')
      const png = await agent.snip({
        x: part.left - viewport.left,
        y: part.top - viewport.top,
        width: part.width,
        height: part.height,
      })
      return { canvas: await pngCanvas(png), box: part }
    },
  }
}
