/** The sprint picker's title and button for writing `count` fix tickets. */
export function fixTicketPickerCopy(count: number) {
  return count > 1
    ? { title: `Where do these ${count} fix tickets go?`, confirmLabel: 'Create fix tickets' }
    : { title: 'Where does the fix ticket go?', confirmLabel: 'Create fix ticket' }
}
