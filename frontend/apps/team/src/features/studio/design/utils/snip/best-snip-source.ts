import { frameScriptSource } from './frame-script-source'
import { narrowedCaptureSource } from './narrowed-capture-source'
import type { FrameSnipper, SnipSource } from './snip-types'
import { tabCaptureSource } from './tab-capture-source'

/** Element Capture (Chrome 132 and later): the element alone, as it paints itself; anything laid over it, our overlay
 *  included, is left out. */
const elementCapture = narrowedCaptureSource({ kind: 'element', maker: 'RestrictionTarget', narrow: 'restrictTo' })

/** Region Capture (Chrome 104 and later): the tab cropped to the element's box; whatever lies over the box is in it,
 *  so the overlay is gone before the frame is taken. */
const regionCapture = narrowedCaptureSource({ kind: 'region', maker: 'CropTarget', narrow: 'cropTo' })

/** The most exact way there is of taking a snip: the framed page drawing it itself when its agent is there, with no
 *  prompt; else, with the tab shared, the element alone, then its box, then the whole tab. */
export function bestSnipSource(agent: FrameSnipper | null = null): SnipSource {
  if (agent?.isReady) return frameScriptSource(agent)
  if (elementCapture.isAvailable()) return elementCapture
  if (regionCapture.isAvailable()) return regionCapture
  return tabCaptureSource
}
