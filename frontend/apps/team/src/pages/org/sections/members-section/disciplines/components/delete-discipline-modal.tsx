import pluralize from 'pluralize'
import { ConfirmModal } from '@blacksmith/ui-kit'
import type { DisciplineActions } from '../hooks'

interface Props {
  actions: DisciplineActions
  /** The name of the discipline people are given in its place. */
  fallbackLabel: string
}

/** Asking before one of the workspace's own disciplines is deleted, saying who it moves. */
export function DeleteDisciplineModal({ actions, fallbackLabel }: Props) {
  const discipline = actions.deleting
  const holders = discipline?.holders ?? 0
  return (
    <ConfirmModal
      isOpen={discipline !== null}
      onClose={actions.cancelDelete}
      onConfirm={actions.confirmDelete}
      isLoading={actions.isDeleting}
      intent="danger"
      title={`Delete ${discipline?.label ?? 'this discipline'}?`}
      description={
        holders > 0
          ? `Whoever holds it (${pluralize('person', holders, true)}) gets the ${fallbackLabel} discipline, and can pick another afterwards.`
          : 'Nobody holds it, so nobody is affected.'
      }
      confirmLabel="Delete"
    />
  )
}
