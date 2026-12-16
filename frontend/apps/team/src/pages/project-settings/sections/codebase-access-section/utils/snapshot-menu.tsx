import { RotateCw, Trash2 } from 'lucide-react'
import type { ActionMenuItem } from '@blacksmith/ui-kit'

interface Options {
  isRebuilding: boolean
  canRebuild: boolean
  onRebuild: () => void
  canRemove: boolean
  isRemoving: boolean
  onRemove: () => void
}

/** The Code Sandbox's menu: rebuilding it, and removing it while there is one. */
export function snapshotMenu({
  isRebuilding,
  canRebuild,
  onRebuild,
  canRemove,
  isRemoving,
  onRemove,
}: Options): ActionMenuItem[] {
  const rebuild: ActionMenuItem = {
    icon: <RotateCw size={13} aria-hidden />,
    label: isRebuilding ? 'Rebuilding…' : 'Rebuild',
    onClick: onRebuild,
    isDisabled: isRebuilding || !canRebuild,
  }
  if (!canRemove) return [rebuild]
  return [
    rebuild,
    { divider: true },
    {
      icon: <Trash2 size={13} aria-hidden />,
      label: isRemoving ? 'Removing…' : 'Remove',
      onClick: onRemove,
      isDisabled: isRemoving,
      isDanger: true,
    },
  ]
}
