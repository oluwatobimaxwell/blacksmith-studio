/** What happens when work that answers later is done: what it gave, what went wrong, and either way. The shape of a
 *  mutation's own callbacks, for the steps built on one. */
export interface Callbacks<T> {
  onSuccess?: (result: T) => void
  onError?: (error: Error) => void
  onSettled?: () => void
}

/** A step that answers through callbacks rather than a promise. */
export type CallbackTask<T> = (callbacks: Callbacks<T>) => void
