import { useState } from 'react'
import { ConfirmModal, useDisclosure, useToast } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useDeleteTask } from '../queries/tasks'

interface UseTaskDeletePromptArgs {
  /** Fired after the row is gone — navigate away, close a drawer,
   *  refetch a list. Deletion is not undoable, so callers use this to
   *  leave a surface that no longer has anything to show. */
  onDeleted?: (task: Task) => void
}

/**
 * Confirm-then-delete for a task, with the dialog owned here so every
 * entry point asks the same question in the same words.
 *
 * Deleting is the destructive twin of cancelling: cancel keeps the row
 * and its history and can be undone; this takes the task, its comments
 * and its PR links with it, leaving only an audit event. The dialog
 * says so, and names the task so a mis-aimed click is visible before
 * it lands.
 */
export function useTaskDeletePrompt({ onDeleted }: UseTaskDeletePromptArgs = {}) {
  const { isOpen, onOpen, onClose } = useDisclosure()
  const [target, setTarget] = useState<Task | null>(null)
  const toast = useToast()
  const remove = useDeleteTask()

  const open = (task: Task) => {
    setTarget(task)
    onOpen()
  }

  const confirm = () => {
    if (!target) return
    remove.mutate(target.id, {
      onSuccess: () => {
        toast({ intent: 'success', title: `${target.title} deleted` })
        onClose()
        onDeleted?.(target)
        setTarget(null)
      },
      onError: (error) =>
        toast({
          intent: 'danger',
          title: 'Could not delete',
          description: error.message,
        }),
    })
  }

  const dialog = (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onClose}
      onConfirm={confirm}
      title={target ? `Delete ${target.code || target.title}?` : 'Delete task?'}
      description={
        `This removes "${target?.title ?? 'the task'}" for good, along ` +
        `with its comments and any linked pull request. It can't be ` +
        `undone — cancel the task instead if you only want it off the ` +
        `board.`
      }
      confirmLabel="Delete task"
      intent="danger"
      isLoading={remove.isPending}
    />
  )

  /** Whether to offer deletion at all. The server answers on the row
   *  itself; the hook that owns the mutation owns the predicate too,
   *  so no component re-derives the access path — and a row that
   *  somehow arrives without capabilities hides the action rather
   *  than offering one the endpoint will refuse. */
  const canDelete = (task: Task) => task.capabilities?.can_delete?.state ?? false

  return { open, dialog, canDelete, isDeleting: remove.isPending }
}
