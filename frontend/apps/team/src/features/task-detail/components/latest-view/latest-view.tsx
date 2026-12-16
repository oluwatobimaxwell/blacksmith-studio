import { CanvasPreview, MIN_PREVIEW_HEIGHT } from '@blacksmith/ui-kit'
import { useCanvasAttachments, useMessageCanvas } from '@/api/hooks/ai'
import { useCanvasViewer } from '@/shared/components/canvas-viewer'

interface LatestViewProps {
  taskId: string
}

/**
 * The window the inline canvas sits in, in pixels.
 *
 * Fixed rather than a ceiling. Here the canvas is one block inside the
 * brief, so a mock-up left to its own height pushes the acceptance
 * criteria off the screen — and a ticket whose layout depends on the
 * shape of whatever was drawn for it reflows differently for every
 * ticket. A known window keeps the page the same shape and puts the
 * whole drawing inside it; Expand is there to see it full size. The
 * same floor every self-sizing preview stands at, so a view reads the
 * same size here as it does in the thread.
 */
const PREVIEW_HEIGHT = MIN_PREVIEW_HEIGHT

/**
 * The newest view filed against this ticket, running on the page.
 *
 * A mockup only helps if you know it exists. Filed views live in a tab
 * the reader has to choose, which is the right home for the list but
 * the wrong one for the answer to "is there a picture of this?" — a
 * teammate can draw the screen a ticket describes and the person
 * building it never look, because nothing on the page said so.
 *
 * The drawing itself, not a line naming it: what the reader wants from
 * a mockup is to look at it, and a title plus a click is the tab
 * again with fewer steps. Same component the message thread uses, so a
 * view reads the same wherever it turns up, and the frame carries its
 * own Expand.
 *
 * Only the latest, and only when there is one — the tab still owns the
 * list, and a ticket nobody has drawn for reads exactly as it did.
 */
export function LatestView({ taskId }: LatestViewProps) {
  const { data } = useCanvasAttachments({ taskId })
  const latest = data?.results?.[0]
  const canvasId = latest?.canvas.id

  // Only the newest one is fetched. The attachments list is card
  // fields alone precisely so a ticket carrying ten views doesn't pull
  // ten documents nobody has looked at.
  const document = useMessageCanvas(canvasId)
  const { open, canvasModal } = useCanvasViewer()

  if (!latest) return null

  const { canvas } = latest

  return (
    <>
      <CanvasPreview
        title={canvas.title}
        html={document.data?.html}
        summary={canvas.summary}
        designWidth={document.data?.design_width ?? canvas.design_width}
        isLoading={document.isLoading}
        height={PREVIEW_HEIGHT}
        hasError={document.isError}
        onExpand={() => open({ id: canvas.id, title: canvas.title })}
      />
      {canvasModal}
    </>
  )
}
