/** Dragging one kind of review note onto the chat, under a type of its own so only the chat takes it: start the drag,
 *  tell from a drag's types whether it carries one (its id can only be read once it lands), and read the id dropped. */
export function noteDrag(mime: string) {
  return {
    start: (dataTransfer: DataTransfer, noteId: string) => {
      dataTransfer.setData(mime, noteId)
      dataTransfer.effectAllowed = 'copy'
    },
    carries: (types: readonly string[]) => types.includes(mime),
    read: (dataTransfer: DataTransfer): string | null => dataTransfer.getData(mime) || null,
  }
}
