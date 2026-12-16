/** Sets a textarea's height to its content's, capped at `maxHeight` pixels when given. */
export function fitTextarea(el: HTMLTextAreaElement, maxHeight?: number) {
  el.style.height = 'auto'
  el.style.height = `${maxHeight === undefined ? el.scrollHeight : Math.min(el.scrollHeight, maxHeight)}px`
}
