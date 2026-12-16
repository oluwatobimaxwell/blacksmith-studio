import type { SnipSource } from './snip-types'
import { grabFrame, openTabStream } from './tab-stream'

/** The whole tab, for browsers that cannot narrow the capture (Firefox, Safari): the frame is the viewport, and the
 *  snip is cut from it by where things sit on screen. Assumes the reader shared this tab. */
export const tabCaptureSource: SnipSource = {
  kind: 'tab',
  capture: async () => {
    const stream = await openTabStream()
    return {
      canvas: await grabFrame(stream),
      box: { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight },
    }
  },
}
