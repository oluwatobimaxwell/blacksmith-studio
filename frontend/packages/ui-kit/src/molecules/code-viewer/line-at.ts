/** The 1-based line an event landed on in the viewer, read off its `data-line`; undefined off the lines. */
export function lineAt(target: EventTarget | null): number | undefined {
  const line = target instanceof Element ? target.closest('[data-line]')?.getAttribute('data-line') : null
  return line ? Number(line) : undefined
}
