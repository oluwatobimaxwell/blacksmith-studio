/** How much of a note's id names it: the server's `NoteRef.LENGTH`, which finds a design note or a review comment by
 *  it, and names a note's picture with it. */
const REF_LENGTH = 8

export function noteRef(note: { id: string }): string {
  return note.id.slice(0, REF_LENGTH)
}
