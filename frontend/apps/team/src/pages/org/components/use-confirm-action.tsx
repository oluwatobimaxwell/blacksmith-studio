import { useState, type ReactNode } from 'react'
import { ConfirmModal } from '@blacksmith/ui-kit'

export interface ConfirmableAction {
  title: string
  /** What it does, in the words somebody needs before saying yes. */
  description?: string
  confirmLabel: string
  /** Red for the ones that cannot be undone. */
  intent?: 'danger'
  run: () => void
}

export interface ConfirmAction {
  /** Put an action in front of the reader. It runs when they agree. */
  ask: (action: ConfirmableAction) => void
  /** Render anywhere in the surface — it is a dialog. */
  modal: ReactNode
}

/**
 * One dialog for every action that should be asked about first.
 *
 * Archiving, reopening, restoring and deleting each want a sentence
 * before they run, and a disclosure apiece is four pieces of state
 * saying the same thing. The caller describes the action; this owns
 * the asking.
 */
export function useConfirmAction(isWorking = false): ConfirmAction {
  const [pending, setPending] = useState<ConfirmableAction | null>(null)

  return {
    ask: setPending,
    modal: (
      <ConfirmModal
        isOpen={Boolean(pending)}
        onClose={() => setPending(null)}
        onConfirm={() => {
          pending?.run()
          setPending(null)
        }}
        title={pending?.title ?? ''}
        description={pending?.description}
        confirmLabel={pending?.confirmLabel ?? 'Confirm'}
        intent={pending?.intent}
        isLoading={isWorking}
      />
    ),
  }
}
