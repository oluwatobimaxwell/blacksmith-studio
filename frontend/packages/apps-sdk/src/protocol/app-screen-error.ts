/** An error a screen hit, told to Studio: one its error boundary caught, which it shows a page for itself
 *  (`isShown`), or one that took the whole screen down, which Studio shows in its place. */
export interface AppScreenError {
  /** The error's own words, such as "Cannot read properties of undefined (reading 'map')". */
  message: string
  /** Where it was thrown, as the browser gives it; '' when it gives none. */
  stack: string
  /** The screen shows its own error page; when false, nothing of the screen is left. */
  isShown: boolean
}

const MAX_MESSAGE = 500
const MAX_STACK = 4000

const textOf = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

/** The error a screen told of, kept to plain text of a bounded size; null where it says nothing usable. */
export function appScreenErrorOf(params: unknown): AppScreenError | null {
  if (!params || typeof params !== 'object') return null
  const { message, stack, isShown } = params as Partial<AppScreenError>
  const said = textOf(message, MAX_MESSAGE)
  return said ? { message: said, stack: textOf(stack, MAX_STACK), isShown: isShown === true } : null
}

/** What was thrown, as an error to tell Studio of: an error's message and stack, or anything else in words. */
export function screenErrorOf(reason: unknown, isShown: boolean): AppScreenError {
  if (reason instanceof Error) return { message: reason.message || reason.name, stack: reason.stack ?? '', isShown }
  const message = typeof reason === 'string' && reason ? reason : 'The screen stopped with an unknown error.'
  return { message, stack: '', isShown }
}
