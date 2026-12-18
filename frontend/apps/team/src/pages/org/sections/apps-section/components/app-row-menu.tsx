import { MoreHorizontal, Pause, Play, Trash2 } from 'lucide-react'
import { ActionMenu, ConfirmModal, IconButton, useDisclosure } from '@blacksmith/ui-kit'
import type { AppActions } from '../hooks'
import type { AppRow } from '../utils'

interface Props {
  label: string
  outside: NonNullable<AppRow['outside']>
  actions: AppActions
}

/** An uploaded app's actions: suspending or resuming it, and removing it once confirmed. */
export function AppRowMenu({ label, outside: { installationId, isSuspended }, actions }: Props) {
  const confirmRemove = useDisclosure()
  return (
    <>
      <ActionMenu
        placement="bottom-end"
        trigger={
          <IconButton
            aria-label={`${label} actions`}
            icon={<MoreHorizontal size={16} aria-hidden />}
            variant="subtle"
            size="sm"
            isLoading={actions.isChanging}
          />
        }
        items={[
          isSuspended
            ? { label: 'Resume', icon: <Play size={14} />, onClick: () => actions.resume(installationId) }
            : { label: 'Suspend', icon: <Pause size={14} />, onClick: () => actions.suspend(installationId) },
          { divider: true },
          { label: 'Remove', icon: <Trash2 size={14} />, isDanger: true, onClick: confirmRemove.onOpen },
        ]}
      />
      <ConfirmModal
        isOpen={confirmRemove.isOpen}
        onClose={confirmRemove.onClose}
        onConfirm={() => actions.remove(installationId)}
        intent="danger"
        title={`Remove ${label}?`}
        description="Its tab leaves every project. Its data is kept for 30 days, so uploading it again within that time brings it back."
        confirmLabel="Remove"
        isLoading={actions.isRemoving}
      />
    </>
  )
}
