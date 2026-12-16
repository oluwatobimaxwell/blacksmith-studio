import { CanvasCard } from '@blacksmith/ui-kit'

export interface CanvasBlockProps {
  canvasId: string
  title: string
  summary?: string
  /** Which version of the view this is, from the block that drew it. */
  version?: number
  onExpand: () => void
}

/**
 * One agent-authored canvas, in the thread.
 *
 * A card, not the view itself. A thread is passing the view by, and a
 * running document in every bubble is a frame to fetch, a script to
 * run and a scaled-down page to squint at for each one the reader
 * scrolls past. The card says what the view is and opens it full
 * size, where it runs as a page. The document is fetched only then.
 */
export function CanvasBlock({ title, summary, version, onExpand }: CanvasBlockProps) {
  return <CanvasCard title={title} summary={summary} version={version} onOpen={onExpand} />
}
