import type { DefaultError, MutationFunction, UseMutationOptions } from '@tanstack/react-query'

/** A generated mutation called with the hook's own variables, so callers
 *  keep passing an id or a body and `variables` stays what they passed. */
export function withVariables<TVariables, TOptions, TData>(
  generated: UseMutationOptions<TData, DefaultError, TOptions>,
  toOptions: (variables: TVariables) => TOptions,
): MutationFunction<TData, TVariables> {
  const request = generated.mutationFn!
  return (variables, context) => request(toOptions(variables), context)
}
