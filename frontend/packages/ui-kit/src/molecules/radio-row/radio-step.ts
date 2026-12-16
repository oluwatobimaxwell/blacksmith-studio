import type { KeyboardEvent } from 'react'

/** The value an arrow key moves a radio group's pick to, wrapping at either end; null for any other key. */
export function radioStep<T>(event: KeyboardEvent, values: readonly T[], current: T): T | null {
  const step =
    event.key === 'ArrowDown' || event.key === 'ArrowRight'
      ? 1
      : event.key === 'ArrowUp' || event.key === 'ArrowLeft'
        ? -1
        : 0
  if (step === 0) return null
  event.preventDefault()
  const index = values.indexOf(current)
  return values[(index + step + values.length) % values.length]!
}
