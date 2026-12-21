/** What a page is called in each place it is named, from its folder's name: `ticket-notes` is
 *  `Path.TicketNotes`, shown by `TicketNotesPage` in `ui/pages/ticket-notes/ticket-notes.tsx`. */
export class PageNames {
  static readonly NAME = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/

  constructor(readonly name: string) {}

  /** Its member of the `Path` enum. */
  get member(): string {
    return this.name
      .split('-')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join('')
  }

  get component(): string {
    return `${this.member}Page`
  }

  /** Its heading to start from: `Ticket notes`. */
  get title(): string {
    return this.name.replace(/-/g, ' ').replace(/^./, (first) => first.toUpperCase())
  }

  /** Its module, under `ui/`, as an import names it. */
  get module(): string {
    return `pages/${this.name}/${this.name}`
  }

  /** Its file, under `ui/`. */
  get file(): string {
    return `${this.module}.tsx`
  }
}
