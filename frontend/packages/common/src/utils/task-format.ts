import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns'

export interface TaskDueLabel {
  text: string
  isOverdue: boolean
}

export function formatTaskDue(value: string | null): TaskDueLabel | null {
  if (!value) return null
  const date = parseISO(value)
  if (!isValid(date)) return null
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const isOverdue = date < today
  const showYear = date.getFullYear() !== today.getFullYear()
  const formatted = format(date, showYear ? 'MMM d, yyyy' : 'MMM d')
  return { text: formatted, isOverdue }
}

export function formatTaskDateTime(value: string | null): string {
  if (!value) return '—'
  const date = parseISO(value)
  if (!isValid(date)) return '—'
  return format(date, 'MMM d, yyyy · h:mm a')
}

export function formatTaskRelative(value: string | null): string {
  if (!value) return '—'
  const date = parseISO(value)
  if (!isValid(date)) return '—'
  return formatDistanceToNowStrict(date, { addSuffix: true })
}
