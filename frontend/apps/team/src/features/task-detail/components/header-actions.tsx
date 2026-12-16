import { ArrowRightLeft, Copy, FileText, Keyboard, Link2, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { ActionMenu, type ActionMenuItem, IconButton, useToast } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useTaskDeletePrompt } from '@/shared/hooks'
import { taskAsMarkdown } from '../utils'

interface HeaderActionsProps {
  task: Task
  onShowShortcuts?: () => void
  /** Where to go once the task no longer exists. */
  onDeleted?: () => void
  /** Opens the task's document to change it; absent for someone who cannot. */
  onEdit?: () => void
  /** Opens moving it to another sprint; absent for someone who cannot. */
  onMove?: () => void
}

/**
 * One control beside the status pill.
 *
 * It used to be three: copy-link, open-PR, and this menu. The PR one
 * went with the redesign — the pipeline's pull-request node is itself
 * a link to GitHub and offers "Open in GitHub" in its own menu, so a
 * third route to the same page was chrome for its own sake. Copy-link
 * is the only way to get the URL, so it survives — as a menu item
 * rather than an icon, since it is a once-a-month action and it was
 * costing a tap target next to a title that had none to spare on a
 * phone.
 */
export function HeaderActions({ task, onShowShortcuts, onDeleted, onEdit, onMove }: HeaderActionsProps) {
  const toast = useToast()
  const deletePrompt = useTaskDeletePrompt({ onDeleted })

  /** `preview` is what the toast shows back. It defaults to the value
   *  because for a link or a code they are the same thing — but a
   *  whole ticket is not something to reprint in a corner of the
   *  screen, so that caller passes its own line. */
  const copy = (value: string, label: string, preview = value) => {
    navigator.clipboard.writeText(value).then(
      () =>
        toast({
          intent: 'success',
          title: `${label} copied`,
          description: preview,
        }),
      () =>
        toast({
          intent: 'danger',
          title: `Couldn't copy ${label.toLowerCase()}`,
        }),
    )
  }

  const items: ActionMenuItem[] = [
    ...(onEdit ? [{ icon: <Pencil size={14} aria-hidden />, label: 'Edit task', onClick: onEdit }] : []),
    ...(onMove ? [{ icon: <ArrowRightLeft size={14} aria-hidden />, label: 'Move task', onClick: onMove }] : []),
    ...(onEdit || onMove ? [{ divider: true as const }] : []),
    {
      icon: <Link2 size={14} aria-hidden />,
      label: 'Copy link to this task',
      onClick: () => copy(window.location.href, 'Link'),
    },
    {
      icon: <Copy size={14} aria-hidden />,
      label: 'Copy task code',
      onClick: () => copy(task.code, 'Code'),
    },
    {
      // For taking the ticket somewhere else — a scratch doc, a
      // message, a model. The brief is already markdown, so it lands
      // as the same shaped document it is here rather than as one
      // flattened paragraph.
      icon: <FileText size={14} aria-hidden />,
      label: 'Copy task as Markdown',
      onClick: () => copy(taskAsMarkdown(task), 'Task', 'Title and brief, as Markdown.'),
    },
  ]

  if (onShowShortcuts) {
    items.push({
      icon: <Keyboard size={14} aria-hidden />,
      label: 'Keyboard shortcuts',
      onClick: onShowShortcuts,
    })
  }

  // Cancelling lives on the status pill and is the reversible option;
  // this is the one that destroys the row, so it only appears for
  // someone the endpoint will accept.
  if (deletePrompt.canDelete(task)) {
    items.push({ divider: true })
    items.push({
      icon: <Trash2 size={14} aria-hidden />,
      label: 'Delete task',
      onClick: () => deletePrompt.open(task),
      isDanger: true,
    })
  }

  return (
    <>
      <ActionMenu
        placement="bottom-end"
        trigger={
          // Matched to the step arrows it now sits beside. Three
          // controls in one cluster wearing two different shapes reads
          // as an accident rather than as a grouping.
          <IconButton
            aria-label="Task actions"
            icon={<MoreHorizontal size={15} aria-hidden />}
            size="sm"
            variant="ghost"
            borderWidth="1px"
            borderColor="border.subtle"
            borderRadius="full"
            color="ink.muted"
            _hover={{ bg: 'surface.subtle', color: 'ink' }}
          />
        }
        items={items}
        listProps={{ minW: '240px' }}
      />
      {deletePrompt.dialog}
    </>
  )
}
