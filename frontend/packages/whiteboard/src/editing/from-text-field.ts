/** Whether a key, copy or paste started in a text field: the board's own words editor, or one around it such as a box
 *  on its bar. The board leaves those alone. */
export function fromTextField(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return (
    target.isContentEditable ||
    target.tagName === 'INPUT' ||
    target.tagName === 'TEXTAREA' ||
    target.tagName === 'SELECT'
  )
}
