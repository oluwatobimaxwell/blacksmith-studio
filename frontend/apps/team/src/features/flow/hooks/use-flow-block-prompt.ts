import { useState } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useFlowBlock } from '@/api/hooks/flow'

/** Blocking a Flow ticket once its reason is written: asked in a prompt, cleared each time it opens. */
export function useFlowBlockPrompt(taskId: string) {
  const dialog = useDisclosure()
  const [reason, setReason] = useState('')
  const block = useFlowBlock(taskId)
  const failed = useFailureToast()
  return {
    isOpen: dialog.isOpen,
    open: () => {
      setReason('')
      dialog.onOpen()
    },
    close: dialog.onClose,
    reason,
    setReason,
    isBlocking: block.isPending,
    canConfirm: reason.trim() !== '',
    confirm: () =>
      block.mutate(
        { path: { task_id: taskId }, body: { reason: reason.trim() } },
        { onSuccess: dialog.onClose, onError: failed("Couldn't block the ticket") },
      ),
  }
}

export type FlowBlockPrompt = ReturnType<typeof useFlowBlockPrompt>
