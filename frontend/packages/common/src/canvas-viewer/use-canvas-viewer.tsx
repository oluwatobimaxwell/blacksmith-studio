import { CanvasModal } from '@blacksmith/ui-kit'
import { useCallback, useState, type ReactNode } from 'react'
import { useMessageCanvas } from '../queries/ai'

export interface OpenCanvas {
  id: string
  title: string
}

export interface UseCanvasViewerOptions {
  /** Controls for the modal header, given the view that is open —
   *  filing it against a sprint, say. Rendered only while one is. */
  renderActions?: (canvas: OpenCanvas) => ReactNode
}

/**
 * Opening an agent-authored view full-screen, wherever it is shown.
 *
 * A canvas is drawn in a conversation but does not only live there —
 * once it is filed against a sprint or a task it is opened from those
 * pages too. All three surfaces want exactly the same thing: hold which
 * view is open, fetch its document, and render one modal. Keeping that
 * here means the expanded view cannot drift into three slightly
 * different versions of itself.
 *
 * Fetching by id rather than taking the document as a prop is what
 * makes the listing cheap: a sprint's row knows only titles until the
 * reader asks for one, and the query is cached forever because a canvas
 * never changes after the turn that drew it.
 */
export function useCanvasViewer({ renderActions }: UseCanvasViewerOptions = {}) {
  const [openCanvas, setOpenCanvas] = useState<OpenCanvas | null>(null)
  const { data, isLoading, isError } = useMessageCanvas(openCanvas?.id)

  const open = useCallback((canvas: OpenCanvas) => setOpenCanvas(canvas), [])
  const close = useCallback(() => setOpenCanvas(null), [])

  const canvasModal = (
    <CanvasModal
      isOpen={!!openCanvas}
      onClose={close}
      title={openCanvas?.title ?? ''}
      html={data?.html}
      isLoading={isLoading}
      errorMessage={isError ? "This view couldn't be loaded." : null}
      designWidth={data?.design_width}
      version={data?.version}
      actions={openCanvas && renderActions ? renderActions(openCanvas) : null}
    />
  )

  return { open, close, openCanvas, canvasModal }
}
