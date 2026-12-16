import type { TaskLink } from '@blacksmith/api'

/** The other tasks on the sprint as choices for what this one waits on, in the sprint's order. */
export function waitsOnOptions(others: TaskLink[]): { value: string; number: number; label: string }[] {
  return others.map((other, index) => ({
    value: other.id,
    number: index + 1,
    label: `${other.code} ${other.title}`.trim(),
  }))
}
