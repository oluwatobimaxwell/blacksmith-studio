/** Who to tell when a field's hidden select is given a value through `.value`, the way a form library writes it on a
 *  reset. Set once on the prototype, not on each select: some DOMs (jsdom among them) refuse a property defined on the
 *  element itself, and only selects with a listener here hear anything. */
const LISTENERS = new WeakMap<HTMLSelectElement, (value: string) => void>()

const NATIVE_VALUE = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!

let isWatching = false

function watchValueWrites(): void {
  if (isWatching) return
  isWatching = true
  Object.defineProperty(HTMLSelectElement.prototype, 'value', {
    ...NATIVE_VALUE,
    set(this: HTMLSelectElement, next: string) {
      NATIVE_VALUE.set!.call(this, next)
      LISTENERS.get(this)?.(NATIVE_VALUE.get!.call(this))
    },
  })
}

/** Calls `listener` with the select's value whenever it is set through `.value`, until the returned function stops it. */
export function onValueWrite(select: HTMLSelectElement, listener: (value: string) => void): () => void {
  watchValueWrites()
  LISTENERS.set(select, listener)
  return () => LISTENERS.delete(select)
}
