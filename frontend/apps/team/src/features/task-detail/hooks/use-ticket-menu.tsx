import { ArrowRightLeft, Copy, FileText, Link2, Pencil, Trash2 } from 'lucide-react'
import type { ActionMenuItem } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useFlowTicketMenu } from '@/features/flow'
import { useCopyWithToast, useTaskDeletePrompt } from '@/shared/hooks'
import { taskAsMarkdown } from '../utils'
import type { TaskView } from './use-task-view'
import { useTaskEdit } from './use-task-edit'
import { useTaskMove } from './use-task-move'

/** The ticket's menu: edit and move for someone who plans the sprints while its sprint is open, on Flow blocking it and
 *  marking it urgent, its link, code and Markdown to copy, and delete for someone the server lets; with the move
 *  picker and the delete and block prompts it opens. */
export function useTicketMenu(view: TaskView, onDeleted: () => void) {
  const { task, sprintId, isReadOnly } = view
  const p = useBuildPath()
  const copy = useCopyWithToast()
  const edit = useTaskEdit({ sprintId, taskId: task?.id, isReadOnly })
  const move = useTaskMove({ task, sprintId, isReadOnly })
  const deletePrompt = useTaskDeletePrompt({ onDeleted })
  const flow = useFlowTicketMenu(task)
  if (!task) return null

  const link = `${window.location.origin}${p.build(Path.TaskDetail, { sprintId: sprintId ?? '', taskId: task.id })}`
  const items: ActionMenuItem[] = [
    ...(edit ? [{ icon: <Pencil size={14} aria-hidden />, label: 'Edit ticket', onClick: edit }] : []),
    ...(move.open
      ? [{ icon: <ArrowRightLeft size={14} aria-hidden />, label: 'Move ticket', onClick: move.open }]
      : []),
    ...(edit || move.open ? [{ divider: true as const }] : []),
    ...(flow.items.length > 0 ? [...flow.items, { divider: true as const }] : []),
    { icon: <Link2 size={14} aria-hidden />, label: 'Copy link to this ticket', onClick: () => copy(link, 'Link') },
    { icon: <Copy size={14} aria-hidden />, label: 'Copy ticket code', onClick: () => copy(task.code, 'Code') },
    {
      icon: <FileText size={14} aria-hidden />,
      label: 'Copy ticket as Markdown',
      onClick: () => copy(taskAsMarkdown(task), 'Ticket', 'Title and brief, as Markdown.'),
    },
    ...(deletePrompt.canDelete(task)
      ? [
          { divider: true as const },
          {
            icon: <Trash2 size={14} aria-hidden />,
            label: 'Delete ticket',
            onClick: () => deletePrompt.open(task),
            isDanger: true,
          },
        ]
      : []),
  ]
  return { items, move, deleteDialog: deletePrompt.dialog, blockPrompt: flow.prompt }
}
