/** A ticket picked up from a list, under types of its own so only what takes tickets takes it: its id, which the
 *  studio panel reads the ticket again by, and its code and title, which the composer's chip shows. */
const MIME = 'application/x-blacksmith-task'
const REF_MIME = 'application/x-blacksmith-task-ref'

/** What a dragged ticket says of itself. */
export interface TaskDragRef {
  id: string
  code: string
  title: string
}

export function startTaskDrag(dataTransfer: DataTransfer, task: TaskDragRef) {
  dataTransfer.setData(MIME, task.id)
  dataTransfer.setData(REF_MIME, JSON.stringify({ id: task.id, code: task.code, title: task.title }))
  dataTransfer.effectAllowed = 'copy'
}

/** Whether a drag carries a ticket, told from its types: what it carries can only be read once it lands. */
export const carriesTask = (types: readonly string[]) => types.includes(MIME)

export const readTaskDrag = (dataTransfer: DataTransfer) => dataTransfer.getData(MIME)

/** The dragged ticket's id, code and title; none for a drag that carries no ticket, or one from before they were
 *  carried. */
export function readTaskRefDrag(dataTransfer: DataTransfer): TaskDragRef | null {
  try {
    const ref = JSON.parse(dataTransfer.getData(REF_MIME) || 'null') as TaskDragRef | null
    return ref?.id ? ref : null
  } catch {
    return null
  }
}
