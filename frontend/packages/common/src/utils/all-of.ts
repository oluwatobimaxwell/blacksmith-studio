import type { CallbackTask, Callbacks } from './callbacks'
import { fail, succeed } from './settle'

/** Several steps run together: every result in their order once all have succeeded, or the first error. Settled once
 *  either way. No steps succeed at once with none. */
export function allOf<T>(tasks: readonly CallbackTask<T>[], callbacks: Callbacks<T[]>): void {
  if (tasks.length === 0) return succeed(callbacks, [])
  const results: T[] = new Array(tasks.length)
  let left = tasks.length
  let failed = false
  tasks.forEach((task, index) =>
    task({
      onSuccess: (result) => {
        if (failed) return
        results[index] = result
        left -= 1
        if (left === 0) succeed(callbacks, results)
      },
      onError: (error) => {
        if (failed) return
        failed = true
        fail(callbacks, error)
      },
    }),
  )
}
