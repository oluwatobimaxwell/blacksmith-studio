import { snapdom } from '@zumer/snapdom'
import type { SnipArea } from './protocol'

/**
 * An area of what the reader sees, drawn from the page's own DOM as a PNG, at the screen's density. SnapDOM's clip is
 * in page coordinates, so the viewport area is moved by how far the page is scrolled; only what the clip touches is
 * drawn, which keeps a long page quick.
 */
export async function captureArea(area: SnipArea): Promise<ArrayBuffer> {
  const blob = await snapdom.toBlob(document.documentElement, {
    type: 'png',
    dpr: window.devicePixelRatio || 1,
    clip: { x: area.x + window.scrollX, y: area.y + window.scrollY, width: area.width, height: area.height },
  })
  return blob.arrayBuffer()
}
