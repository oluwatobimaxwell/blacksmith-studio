import { Button, TextareaField, VStack } from '@blacksmith/apps-ui'
import { useTicketNoteForm } from '../hooks/use-ticket-note-form'

/** The app's own note on a ticket, kept by its backend: written here and saved. */
export function TicketNote({ ticketId }: { ticketId: string }) {
  const form = useTicketNoteForm(ticketId)

  return (
    <VStack align="stretch" spacing="sm">
      <TextareaField
        label="Note"
        value={form.text}
        onChange={(event) => form.setText(event.target.value)}
        error={form.error}
      />
      <Button alignSelf="flex-start" size="sm" isLoading={form.isSaving} onClick={form.save}>
        Save note
      </Button>
    </VStack>
  )
}
