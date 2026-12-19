import { OPERATIONS, type OperationName, type StudioCalls } from '@blacksmith/apps-sdk/api'
import { useMutation, useQuery, useQueryClient, type UseMutationOptions } from '@tanstack/react-query'
import { QueryKey } from '../query/query-key'
import { hookName } from './hook-name'
import type { StudioHooks } from './studio-hooks-types'

type Call = (args?: unknown) => Promise<unknown>
type AnyChangeOptions = Omit<UseMutationOptions<unknown, unknown, unknown, unknown>, 'mutationFn'>

/** A query hook for each call that reads and a mutation hook for each that changes, made over a screen's calls. */
export class StudioHooksOf {
  static of(calls: StudioCalls): StudioHooks {
    const hooks = Object.keys(OPERATIONS).map((each) => {
      const name = each as OperationName
      const call: Call = (args) => (calls[name] as Call)(args)
      const hook =
        OPERATIONS[name].method === 'GET' ? StudioHooksOf.reading(name, call) : StudioHooksOf.changing(name, call)
      return [hookName(name), hook]
    })
    return Object.fromEntries(hooks) as unknown as StudioHooks
  }

  private static reading(name: OperationName, call: Call) {
    return (args?: unknown, options?: object) =>
      useQuery({ ...options, queryKey: QueryKey.of(name, args), queryFn: () => call(args) })
  }

  /** A change reads every answer about its resource again before its own `onSuccess`. */
  private static changing(name: OperationName, call: Call) {
    return (options: AnyChangeOptions = {}) => {
      const client = useQueryClient()
      return useMutation<unknown, unknown, unknown, unknown>({
        ...options,
        mutationFn: call,
        onSuccess: async (...done) => {
          await client.invalidateQueries({ queryKey: [QueryKey.resourceOf(name)] })
          return options.onSuccess?.(...done)
        },
      })
    }
  }
}
