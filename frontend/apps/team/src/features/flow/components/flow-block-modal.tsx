import { ConfirmModal, TextareaField } from '@blacksmith/ui-kit'
import type { FlowBlockPrompt } from '../hooks/use-flow-block-prompt'

/** Asks what blocks a Flow ticket before marking it blocked. */
export function FlowBlockModal({ prompt }: { prompt: FlowBlockPrompt }) {
  return (
    <ConfirmModal
      isOpen={prompt.isOpen}
      onClose={prompt.close}
      onConfirm={prompt.confirm}
      isLoading={prompt.isBlocking}
      isConfirmDisabled={!prompt.canConfirm}
      title="Mark as blocked"
      confirmLabel="Mark as blocked"
      description={
        <TextareaField
          label="What blocks it"
          helper="Shown on its card. It keeps its stage and its place in the count until the block is cleared."
          placeholder="Waiting on the payment provider's test keys"
          value={prompt.reason}
          onChange={(event) => prompt.setReason(event.target.value)}
          rows={3}
        />
      }
    />
  )
}
