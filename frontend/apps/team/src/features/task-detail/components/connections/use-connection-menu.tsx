import { Copy, ExternalLink, Pencil, Trash2 } from 'lucide-react'
import { type ActionMenuItem, useToast } from '@blacksmith/ui-kit'
import { track } from '@/shared/measurement'

interface UseConnectionMenuArgs {
  /** Which artifact this menu fronts (e.g. "pr", "branch") — the
   *  dimension the Open-in-GitHub event reports on. */
  kind: string
  /** Value written to the clipboard for the Copy item. */
  copyValue: string
  /** Toast title + menu label for Copy (e.g. "Copy branch name"). */
  copyLabel: string
  /** External link target (e.g. GitHub branch / PR page). Null hides
   *  the Open item. */
  externalUrl: string | null
  isReadOnly: boolean
  /** Menu label for Edit (e.g. "Edit branch"). */
  editLabel: string
  /** Menu label for Remove (e.g. "Remove branch"). */
  removeLabel: string
  onEdit: () => void
  onRemove: () => void
}

/** Builds the standard connection overflow menu: Copy · Open in
 *  GitHub · Edit · Remove. Read-only callers see only Copy / Open. */
export function useConnectionMenu({
  kind,
  copyValue,
  copyLabel,
  externalUrl,
  isReadOnly,
  editLabel,
  removeLabel,
  onEdit,
  onRemove,
}: UseConnectionMenuArgs): ActionMenuItem[] {
  const toast = useToast()

  const copy = () => {
    navigator.clipboard.writeText(copyValue).then(
      () =>
        toast({
          intent: 'success',
          title: `${copyLabel.replace(/^Copy /, '')} copied`,
          description: copyValue,
        }),
      () =>
        toast({
          intent: 'danger',
          title: `Couldn't copy`,
        }),
    )
  }

  const openExternal = () => {
    if (!externalUrl) return
    track('task_github_opened', { kind })
    window.open(externalUrl, '_blank', 'noreferrer')
  }

  const items: ActionMenuItem[] = [{ icon: <Copy size={14} aria-hidden />, label: copyLabel, onClick: copy }]
  if (externalUrl) {
    items.push({
      icon: <ExternalLink size={14} aria-hidden />,
      label: 'Open in GitHub',
      onClick: openExternal,
    })
  }
  if (!isReadOnly) {
    items.push({
      icon: <Pencil size={14} aria-hidden />,
      label: editLabel,
      onClick: onEdit,
    })
    items.push({ divider: true })
    items.push({
      icon: <Trash2 size={14} aria-hidden />,
      label: removeLabel,
      onClick: onRemove,
      isDanger: true,
    })
  }
  return items
}
