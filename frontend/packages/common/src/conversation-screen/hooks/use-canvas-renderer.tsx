import { CanvasCard, CanvasFailed, type ToolUseRenderer } from '@blacksmith/ui-kit'
import { useCallback } from 'react'
import { AttachCanvasControl, useCanvasViewer } from '../../canvas-viewer'
import { CANVAS_TOOL_NAME, canvasShows } from '@blacksmith/common'
import { CanvasBlock } from '../components/canvas-block'

/** What the reader sends when they ask for the view again. Phrased as
 *  the reader speaking, because that is what it is — it goes into the
 *  thread under their name. */
const RETRY_PROMPT = 'That view didn’t come through — could you draw it again?'

/**
 * Makes agent-authored canvases work on every conversation surface.
 *
 * Wired here rather than page-by-page because `render_canvas` is on
 * every agent — a teammate that can draw in the interview but not in a
 * channel would be a distinction the user has no way to predict.
 *
 * Canvas blocks are claimed before the caller's renderer sees them;
 * everything else falls through untouched, so a page keeps its own
 * `null`-hides-the-block semantics for its own tools.
 */
export function useCanvasRenderer(callerRenderer?: ToolUseRenderer, send?: (text: string) => Promise<void>) {
  // The expanded view reads the same cache entry the inline preview
  // already filled, so opening a canvas the reader can see is instant.
  const { open, canvasModal } = useCanvasViewer({
    // Filing is offered where the reader is looking at the view, not on
    // the thumbnail they scrolled past.
    renderActions: (canvas) => <AttachCanvasControl canvasId={canvas.id} title={canvas.title} />,
  })

  const renderToolUse = useCallback<ToolUseRenderer>(
    (block, message) => {
      if (block.name !== CANVAS_TOOL_NAME) {
        return callerRenderer?.(block, message) ?? null
      }
      const title = asText(block.input.title) || 'Generated view'
      const shows = canvasShows(block)
      // The run had already drawn one, and this repeat was refused
      // before it was stored. The reader is not missing anything —
      // the view they were promised is further up the thread.
      if (shows === 'nothing') return null
      // On its way: the card it will become, with what the agent is
      // reading written on it. It turns into the view in place.
      if (shows === 'drawing') {
        return <CanvasCard title={title} summary={asText(block.input.progress)} isDrawing />
      }
      // Refused at write time. The agent was told why, but the reader
      // was told nothing at all until now: a reply that discusses a
      // diagram nobody can see is worse than an empty space, and the
      // retry belongs to the person who noticed.
      if (shows === 'failure') {
        return <CanvasFailed title={title} onRetry={send ? () => void send(RETRY_PROMPT) : undefined} />
      }
      const canvasId = asText(block.input.canvas_id)
      return (
        <CanvasBlock
          canvasId={canvasId}
          title={title}
          summary={asText(block.input.summary)}
          version={asVersion(block.input.version)}
          onExpand={() => open({ id: canvasId, title })}
        />
      )
    },
    [callerRenderer, open, send],
  )

  return { renderToolUse, canvasModal }
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

function asVersion(value: unknown): number | undefined {
  return typeof value === 'number' && value > 1 ? value : undefined
}
