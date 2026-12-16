/** What a task waits on, from the tasks it names as the list labels them: the one by name, several by count. */
export function waitsOnLabel(labels: string[]): string {
  if (labels.length === 0) return 'Waits on nothing'
  if (labels.length === 1) return `Waits on ${labels[0]}`
  return `Waits on ${labels.length} tasks`
}
