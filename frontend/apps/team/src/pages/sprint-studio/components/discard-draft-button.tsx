import { Button, ConfirmModal, useDisclosure } from '@blacksmith/ui-kit'

interface DiscardDraftButtonProps {
  /** Throws it away; `onSettled` once that has worked or not. */
  onDiscard: (onSettled: () => void) => void
  isDiscarding: boolean
}

/** Throws the draft away, once confirmed. */
export function DiscardDraftButton({ onDiscard, isDiscarding }: DiscardDraftButtonProps) {
  const confirm = useDisclosure()
  return (
    <>
      <Button variant="ghost" size="xs" onClick={confirm.onOpen}>
        Discard
      </Button>
      <ConfirmModal
        isOpen={confirm.isOpen}
        onClose={confirm.onClose}
        onConfirm={() => onDiscard(confirm.onClose)}
        title="Discard this draft?"
        description="The draft and its tasks are deleted. This can't be undone."
        confirmLabel="Discard"
        intent="danger"
        isLoading={isDiscarding}
      />
    </>
  )
}
