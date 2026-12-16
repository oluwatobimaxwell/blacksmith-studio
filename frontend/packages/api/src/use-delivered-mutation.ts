import { useCallback } from 'react'
import { useMutation, type MutateOptions, type UseMutationOptions, type UseMutationResult } from '@tanstack/react-query'

/** A mutation without `mutateAsync`: callers react in `mutate`'s `onSuccess`, `onError` or `onSettled`. Taken off each
 *  of TanStack's states in turn, so `isError` still narrows `error`. */
export type WithoutMutateAsync<TResult> = TResult extends unknown ? Omit<TResult, 'mutateAsync'> : never

export type DeliveredMutation<TData, TError, TVariables, TOnMutateResult> = WithoutMutateAsync<
  UseMutationResult<TData, TError, TVariables, TOnMutateResult>
>

/** The error as it was raised. */
const asRaised = (raw: unknown) => raw

/**
 * TanStack's `useMutation`, whose `mutate` tells every call its own answer.
 *
 * TanStack's per-call callbacks fire for the latest call only, and not at
 * all once the component that made the call has unmounted: several uploads
 * at once lost all but the last answer, and a sign-out that clears the
 * cache can unmount the page waiting to move on. Here each call's
 * `onSuccess`, `onError` and `onSettled` run off that call's own promise,
 * whose rejection is always handled. `toError` shapes the error first.
 *
 * `mutateAsync` is not offered, so a failure is always met where it is
 * asked for. `mutate` is keyed on TanStack's stable `mutateAsync`: keyed on
 * the mutation object, new on every state change, an effect that called it
 * re-ran after each answer and asked again, forever.
 */
export function useDeliveredMutation<TData, TError = Error, TVariables = void, TOnMutateResult = unknown>(
  options: UseMutationOptions<TData, TError, TVariables, TOnMutateResult>,
  toError: (raw: unknown) => TError = asRaised as (raw: unknown) => TError,
): DeliveredMutation<TData, TError, TVariables, TOnMutateResult> {
  const { mutate: _ownMutate, mutateAsync, ...state } = useMutation(options)
  const mutate = useCallback(
    (variables: TVariables, callbacks?: MutateOptions<TData, TError, TVariables, TOnMutateResult>) => {
      // Not produced on this path; no caller reads them.
      const onMutateResult = undefined as TOnMutateResult
      const context = undefined as never
      mutateAsync(variables).then(
        (data) => {
          callbacks?.onSuccess?.(data, variables, onMutateResult, context)
          callbacks?.onSettled?.(data, null, variables, onMutateResult, context)
        },
        (raw: unknown) => {
          const error = toError(raw)
          callbacks?.onError?.(error, variables, onMutateResult, context)
          callbacks?.onSettled?.(undefined, error, variables, onMutateResult, context)
        },
      )
    },
    [mutateAsync, toError],
  )
  return { ...state, mutate } as DeliveredMutation<TData, TError, TVariables, TOnMutateResult>
}
