import type { AppStorage } from '@blacksmith/apps-sdk/server'
import type { TicketNote } from '../../shared/ticket-note'

/** Where the notes are kept: one storage key per ticket. The only code that reads or writes them. */
export class NoteStore {
  constructor(private readonly storage: AppStorage) {}

  get(ticketId: string) {
    return this.storage.get<TicketNote>(this.key(ticketId))
  }

  set(note: TicketNote) {
    return this.storage.set(this.key(note.ticketId), note)
  }

  delete(ticketId: string) {
    return this.storage.delete(this.key(ticketId))
  }

  private key(ticketId: string) {
    return `note:${ticketId}`
  }
}
