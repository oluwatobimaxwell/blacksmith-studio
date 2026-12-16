import {
  Archive,
  ArchiveRestore,
  BookOpen,
  CheckCircle2,
  MoreHorizontal,
  Pencil,
  Plus,
  ScrollText,
  Trash2,
} from 'lucide-react'
import { ActionMenu, IconButton, type ActionMenuItem } from '@blacksmith/ui-kit'

interface SprintActionsMenuProps {
  /** Opens the sprint's plan: to change it for someone who manages the
   *  project's sprints, to read it for everyone else. */
  onOpenPlan: () => void
  canEditPlan: boolean
  /** Opens the sprint's brief to read; absent when it has none. */
  onReadBrief?: () => void
  /** Opens a new task's document on the sprint; absent for someone who cannot add one. */
  onAddTask?: () => void
  /** Server-gated: `active` + every task `done`. When false, the
   *  "Complete sprint" item renders disabled with a quiet hint. */
  canComplete: boolean
  onComplete: () => void
  /** Archive + delete are for whoever may manage the project
   *  (server-enforced). Hidden for everyone else so they never click
   *  through a confirm dialog into a 403. */
  canManage: boolean
  /** Archive is accepted from any sprint status so there's no
   *  conditional disabled state — the prop only exists to wire the
   *  click handler. */
  onArchive: () => void
  /** Server-gated: `planned` or `archived`. Active / completed must
   *  be archived first so their audit trail survives the cleanup. */
  canDelete: boolean
  onDelete: () => void
  /** Opens the set-aside drawer — cancelled tasks and rejected
   *  drafts. Always available: the board gives no other way to reach
   *  them, so it can't be gated on sprint state. */
  onOpenSetAside: () => void
}

/**
 * `[⋯]` kebab on the right of the sprint header: the sprint's plan and
 * brief, the drawer of work that was set aside, and retiring the sprint.
 * Kept out of the header itself, so it reads plain over the work.
 */
export function SprintActionsMenu({
  onOpenPlan,
  canEditPlan,
  onReadBrief,
  onAddTask,
  canComplete,
  onComplete,
  canManage,
  onArchive,
  canDelete,
  onDelete,
  onOpenSetAside,
}: SprintActionsMenuProps) {
  const items: ActionMenuItem[] = [
    ...(onAddTask ? [{ label: 'Add task', icon: <Plus size={14} aria-hidden />, onClick: onAddTask }] : []),
    {
      label: canEditPlan ? 'Edit sprint' : 'View plan',
      icon: canEditPlan ? <Pencil size={14} aria-hidden /> : <ScrollText size={14} aria-hidden />,
      onClick: onOpenPlan,
    },
    ...(onReadBrief ? [{ label: 'Read brief', icon: <BookOpen size={14} aria-hidden />, onClick: onReadBrief }] : []),
    {
      label: 'Set aside',
      icon: <ArchiveRestore size={14} aria-hidden />,
      onClick: onOpenSetAside,
    },
    { divider: true },
    {
      label: 'Complete sprint',
      icon: <CheckCircle2 size={14} aria-hidden />,
      onClick: onComplete,
      isDisabled: !canComplete,
      disabledHint: 'Available once every task is done.',
    },
  ]

  // Archive + delete retire the shared board: only whoever may manage
  // the project (its owner, or the workspace's owner or an admin).
  if (canManage) {
    items.push(
      {
        label: 'Archive sprint',
        icon: <Archive size={14} aria-hidden />,
        onClick: onArchive,
      },
      { divider: true },
      {
        label: 'Delete sprint',
        icon: <Trash2 size={14} aria-hidden />,
        onClick: onDelete,
        isDisabled: !canDelete,
        // The deletable states are deliberate: active/completed have
        // history we shouldn't lose, so the user archives first.
        disabledHint: 'Archive the sprint first — active and completed sprints ' + "can't be deleted directly.",
        isDanger: true,
      },
    )
  }

  return (
    <ActionMenu
      placement="bottom-end"
      isLazy
      trigger={
        <IconButton
          aria-label="Sprint actions"
          icon={<MoreHorizontal size={16} aria-hidden />}
          variant="ghost"
          size="sm"
          color="ink.muted"
          _hover={{ color: 'ink', bg: 'surface.raised' }}
        />
      }
      items={items}
      listProps={{
        bg: 'surface.paper',
        borderColor: 'border.subtle',
        boxShadow: 'md',
        py: 'xs',
        minW: '240px',
      }}
    />
  )
}
