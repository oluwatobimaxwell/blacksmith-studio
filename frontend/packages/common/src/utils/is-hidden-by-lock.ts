/** Whether a locked sprint or task keeps its content hidden. The sprint at
 *  its kickoff, and its tasks, are locked for work but open to read. */
export function isHiddenByLock(item: { is_locked: boolean; is_preview: boolean }): boolean {
  return item.is_locked && !item.is_preview
}
