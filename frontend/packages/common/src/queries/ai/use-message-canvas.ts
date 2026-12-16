import { aiCanvasesRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * Fetches the document for one agent-authored canvas.
 *
 * Bodies are deliberately not part of the conversation payload — a
 * thread with a dozen canvases in it would otherwise ship a dozen
 * documents on every message load. The `tool_use` block carries the
 * title and summary needed for the card; this only runs once the
 * reader scrolls a canvas into view.
 *
 * Never stale: a `MessageCanvas` is created once by the agent turn
 * that produced it and has no update path at all. Left on the global
 * defaults, every canvas a reader had scrolled past would re-fetch its
 * whole document on each window refocus — a thread with twenty of them
 * is twenty requests and megabytes of bytes that cannot have changed.
 */
export function useMessageCanvas(canvasId: string | undefined) {
  return useApiQuery({
    ...aiCanvasesRetrieveOptions({ path: { canvas_id: canvasId ?? '' } }),
    enabled: !!canvasId,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  })
}
