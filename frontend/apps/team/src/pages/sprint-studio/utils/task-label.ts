/** A task as the list numbers it: "3. Build the sign-in form". */
export function taskLabel(index: number, title: string): string {
  return `${index + 1}. ${title.trim() || 'Untitled task'}`
}
