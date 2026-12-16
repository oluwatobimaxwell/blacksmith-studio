/** A key for a task the form holds that is not saved yet. */
export function newTaskKey(): string {
  return `new-${crypto.randomUUID()}`
}
