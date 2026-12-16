import { MoreHorizontal, RefreshCw, Trash2 } from 'lucide-react'
import { ActionMenu, ConfirmModal, IconButton, useDisclosure } from '@blacksmith/ui-kit'
import type { Connector } from '@blacksmith/api'
import type { ConnectorActions } from '../hooks'

interface Props {
  connector: Connector
  actions: ConnectorActions
}

/** A connector's less frequent actions: listing its tools again, and removing it once confirmed. */
export function ConnectorCardMenu({ connector, actions }: Props) {
  const confirmRemove = useDisclosure()
  return (
    <>
      <ActionMenu
        placement="bottom-end"
        trigger={
          <IconButton
            aria-label={`${connector.name} actions`}
            icon={<MoreHorizontal size={16} aria-hidden />}
            variant="subtle"
            size="sm"
            isLoading={actions.isRefreshing}
          />
        }
        items={[
          { label: 'List tools again', icon: <RefreshCw size={14} />, onClick: () => actions.refresh(connector) },
          { divider: true },
          { label: 'Remove', icon: <Trash2 size={14} />, isDanger: true, onClick: confirmRemove.onOpen },
        ]}
      />
      <ConfirmModal
        isOpen={confirmRemove.isOpen}
        onClose={confirmRemove.onClose}
        onConfirm={() => actions.remove(connector)}
        intent="danger"
        title={`Remove ${connector.name}?`}
        description="Its credential is deleted, and no project's agents can call it any more. You can add it again later."
        confirmLabel="Remove"
        isLoading={actions.isRemoving}
      />
    </>
  )
}
