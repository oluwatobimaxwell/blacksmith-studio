import type { StudioRequest } from '@blacksmith/apps-sdk/server'
import { emptyNote, type TicketNote } from '../../shared/ticket-note'
import { NoteStore } from '../stores/note-store'

/** The app's notes on tickets: the rules for them, with where they are kept left to the store. */
export class TicketNotes {
  constructor(private readonly store: NoteStore) {}

  /** The notes as the person making the request sees them. */
  static of(request: StudioRequest) {
    return new TicketNotes(new NoteStore(request.backend.storage))
  }

  async read(ticketId: string): Promise<TicketNote> {
    return (await this.store.get(ticketId)) ?? emptyNote(ticketId)
  }

  /** Keeps the note trimmed; an empty one is taken away rather than kept. */
  async save(ticketId: string, text: string): Promise<TicketNote> {
    const trimmed = text.trim()
    if (!trimmed) {
      await this.store.delete(ticketId)
      return emptyNote(ticketId)
    }
    const note = { ticketId, text: trimmed, updatedAt: new Date().toISOString() }
    await this.store.set(note)
    return note
  }
}
