import type { CallbackTask } from './callbacks'

/** How a batch of steps came out: the results of those that worked, and the errors of those that did not. */
export interface Settled<T> {
  done: T[]
  failed: Error[]
}

/** Several steps run together, each to its end whatever the others do: `onDone` hears them all once the last has
 *  answered. At once with none. */
export function settleAll<T>(tasks: readonly CallbackTask<T>[], onDone: (settled: Settled<T>) => void): void {
  const settled: Settled<T> = { done: [], failed: [] }
  let left = tasks.length
  if (left === 0) return onDone(settled)
  const answered = () => {
    left -= 1
    if (left === 0) onDone(settled)
  }
  tasks.forEach((task) =>
    task({
      onSuccess: (result) => {
        settled.done.push(result)
        answered()
      },
      onError: (error) => {
        settled.failed.push(error)
        answered()
      },
    }),
  )
}
