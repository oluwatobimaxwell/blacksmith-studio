import { useState } from 'react'
import { Shapes } from 'lucide-react'
import { useCanvasAttachments, useDetachCanvas } from '@/api/hooks/ai'
import { PanelEmpty } from '@blacksmith/common'
import { AttachedCanvasList, useCanvasViewer } from '@/shared/components/canvas-viewer'

/** Ten to a page across every tab on the ticket, so moving between
 *  them does not change the shape of the thing you are reading. */
const PAGE_SIZE = 10

interface TaskViewsProps {
  taskId: string
  isReadOnly: boolean
}

/**
 * The views drawn for this task.
 *
 * A mockup a teammate drew while working the task belongs beside the
 * task, not several hundred messages back in whichever thread it came
 * up in. Filed views land here.
 *
 * Unlike the sprint's ledger row, this one says so when it is empty:
 * the reader chose this tab and is owed an answer, whereas a row on a
 * dashboard nobody asked for should stay out of the way.
 */
export function TaskViews({ taskId, isReadOnly }: TaskViewsProps) {
  const [page, setPage] = useState(1)
  const { data, isLoading } = useCanvasAttachments({
    taskId,
    page,
    pageSize: PAGE_SIZE,
  })
  const total = data?.count ?? 0
  const { open, canvasModal } = useCanvasViewer()
  const detach = useDetachCanvas()

  return (
    <>
      <AttachedCanvasList
        attachments={data?.results ?? []}
        isLoading={isLoading}
        page={page}
        pageCount={Math.max(1, Math.ceil(total / PAGE_SIZE))}
        pageSize={PAGE_SIZE}
        total={total}
        onPageChange={setPage}
        onOpen={(attachment) => open({ id: attachment.canvas.id, title: attachment.canvas.title })}
        onDetach={isReadOnly ? undefined : (attachment) => detach.mutate(attachment.id)}
        frameEmpty={false}
        empty={
          <PanelEmpty
            icon={<Shapes size={20} aria-hidden />}
            title="No views yet"
            description="Diagrams and mockups drawn for this task get filed here. Ask the agent to draw one."
          />
        }
      />
      {canvasModal}
    </>
  )
}
