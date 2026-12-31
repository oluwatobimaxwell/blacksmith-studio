import { useEffect, useState } from 'react'
import { useSaveTicketNote } from '../../../api/use-save-ticket-note'
import { useTicketNote } from '../../../api/use-ticket-note'

/** The note being written on a ticket: what it says, starting from the one saved, and saving it. */
export function useTicketNoteForm(ticketId: string) {
  const saved = useTicketNote(ticketId)
  const saving = useSaveTicketNote(ticketId)
  const [text, setText] = useState('')
  useEffect(() => setText(saved.data?.text ?? ''), [saved.data?.text])

  return {
    text,
    setText,
    save: () => saving.mutate(text),
    isSaving: saving.isPending,
    error: saving.error?.message,
  }
}
