/** Where the notes are kept: one storage key per ticket. The only code that reads or writes them. */
export class NoteStore {
  constructor(storage) {
    this.storage = storage
  }

  get(ticketId) {
    return this.storage.get(this.key(ticketId))
  }

  set(note) {
    return this.storage.set(this.key(note.ticketId), note)
  }

  delete(ticketId) {
    return this.storage.delete(this.key(ticketId))
  }

  key(ticketId) {
    return `note:${ticketId}`
  }
}
