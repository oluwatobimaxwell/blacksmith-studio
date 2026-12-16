import type { Callbacks } from './callbacks'

/** Work done: its result to `onSuccess`, then `onSettled`. */
export function succeed<T>(callbacks: Callbacks<T>, result: T): void {
  callbacks.onSuccess?.(result)
  callbacks.onSettled?.()
}

/** Work that went wrong: the error to `onError`, then `onSettled`. */
export function fail(callbacks: Callbacks<never>, error: Error): void {
  callbacks.onError?.(error)
  callbacks.onSettled?.()
}
