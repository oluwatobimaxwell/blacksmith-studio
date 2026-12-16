/** In the unified diff, the line-number cell of the row an element sits in: the only cell the library's line picking
 *  listens to. Null outside a row, and in the split diff, which maps its own cells. */
export function rowNumberCell(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null
  return target.closest('tr')?.querySelector<HTMLElement>('td.diff-line-num') ?? null
}
