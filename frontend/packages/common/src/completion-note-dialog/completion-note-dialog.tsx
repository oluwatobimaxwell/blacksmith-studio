import { useEffect, useState } from 'react'
import { Button, Dialog, Flex, Text, Textarea } from '@blacksmith/ui-kit'

interface CompletionNoteDialogProps {
  isOpen: boolean
  onClose: () => void
  onSubmit: (note: string) => void
  isSubmitting?: boolean
  /** Optional heading override. Defaults to the "no PR" copy. */
  title?: string
  /** Optional description override. */
  description?: string
}

/**
 * Shared modal for the "close a task without a linked PR" flow.
 *
 * The backend `DoneGate` refuses to move a task into `done` when it
 * has no PR unless the user explains what they did. This dialog
 * collects the note before the transition fires — a Cancel closes
 * without sending; Submit fires the mutation with the note attached.
 *
 * The submit button stays disabled until the textarea has non-whitespace
 * content — the gate rejects empty notes, so no reason to round-trip.
 */
export function CompletionNoteDialog({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting = false,
  title = 'Confirm task completion',
  description,
}: CompletionNoteDialogProps) {
  const [note, setNote] = useState('')

  useEffect(() => {
    // Reset each time the dialog opens so a previous entry doesn't
    // leak into a new attempt.
    if (isOpen) setNote('')
  }, [isOpen])

  const canSubmit = note.trim().length > 0 && !isSubmitting

  const handleSubmit = () => {
    if (!canSubmit) return
    onSubmit(note.trim())
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={isSubmitting ? () => undefined : onClose}
      title={title}
      description={
        description ??
        "This task has no PR linked, so there's nothing for the " +
          'reviewer to sign off. Add a short note explaining what you ' +
          "did to complete it — it'll live on the task as the audit " +
          'trail.'
      }
      size="md"
      closeOnEsc={!isSubmitting}
      closeOnOverlayClick={!isSubmitting}
      footer={
        <Flex gap="sm" justify="flex-end" w="full">
          <Button variant="subtle" onClick={onClose} isDisabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            isDisabled={!canSubmit}
            isLoading={isSubmitting}
            loadingText="Marking done…"
          >
            Mark done
          </Button>
        </Flex>
      }
    >
      <Flex direction="column" gap="sm">
        <Textarea
          placeholder={
            'e.g. Updated the README with the new endpoint, or paired ' + 'with a teammate on their PR, or …'
          }
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={5}
          autoFocus
          maxLength={4000}
          isDisabled={isSubmitting}
        />
        <Text variant="muted" fontSize="12px">
          Keep it short but specific. 4000 characters max.
        </Text>
      </Flex>
    </Dialog>
  )
}
