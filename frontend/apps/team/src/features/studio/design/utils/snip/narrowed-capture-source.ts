import type { SnipSource } from './snip-types'
import { grabFrame, openTabStream, videoTrack } from './tab-stream'

interface TargetMaker {
  fromElement: (element: Element) => Promise<unknown>
}

interface Narrowing {
  kind: SnipSource['kind']
  /** The browser's maker of what the capture is narrowed to: `RestrictionTarget` or `CropTarget`. */
  maker: 'RestrictionTarget' | 'CropTarget'
  /** The track's method that narrows it: `restrictTo` or `cropTo`. */
  narrow: 'restrictTo' | 'cropTo'
}

/** A source that has the browser narrow the shared tab to one element, so the frame is that element's box and
 *  nothing is scaled by guesswork. It works on this tab only: sharing another refuses it. */
export function narrowedCaptureSource({ kind, maker, narrow }: Narrowing): SnipSource & { isAvailable: () => boolean } {
  const targets = () => (globalThis as unknown as Record<string, TargetMaker | undefined>)[maker]
  return {
    kind,
    isAvailable: () => targets() !== undefined,
    capture: async (target) => {
      const stream = await openTabStream()
      try {
        const to = await targets()!.fromElement(target)
        await (videoTrack(stream) as unknown as Record<string, (to: unknown) => Promise<void>>)[narrow]!(to)
      } catch {
        stream.getTracks().forEach((track) => track.stop())
        throw new Error('Share this tab to snip the page.')
      }
      return { canvas: await grabFrame(stream), box: target.getBoundingClientRect() }
    },
  }
}
