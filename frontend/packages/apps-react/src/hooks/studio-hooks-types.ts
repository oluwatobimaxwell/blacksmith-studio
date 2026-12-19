import type { ArgsOf, CallArgs, OPERATIONS, OperationName, Operations, StudioError } from '@blacksmith/apps-sdk/api'
import type { UseMutationOptions, UseMutationResult, UseQueryOptions, UseQueryResult } from '@tanstack/react-query'

type Data<Name extends OperationName> = Operations[Name]['data']
type Answer<Name extends OperationName> = Operations[Name]['response']

/** The calls that read: each has a query hook. */
export type ReadName = {
  [Name in OperationName]: (typeof OPERATIONS)[Name]['method'] extends 'GET' ? Name : never
}[OperationName]

/** The calls that change something: each has a mutation hook. */
export type ChangeName = Exclude<OperationName, ReadName>

/** What a query hook takes besides its call's arguments: React Query's options, but its key and its call. */
export type ReadOptions<Name extends ReadName> = Omit<
  UseQueryOptions<Answer<Name>, StudioError>,
  'queryKey' | 'queryFn'
>

/** React Query's options for a mutation hook, but its call. */
export type ChangeOptions<Name extends ChangeName> = Omit<
  UseMutationOptions<Answer<Name>, StudioError, CallArgs<Data<Name>>>,
  'mutationFn'
>

/** One hook per call: `useGetTickets(args?, options?)` reads, and `useCreateTicket(options?)` gives a mutation to
 *  change; a change reads its resource's answers again. */
export type StudioHooks = {
  [Name in ReadName as `use${Capitalize<Name>}`]: (
    ...params: [...ArgsOf<Data<Name>>, options?: ReadOptions<Name>]
  ) => UseQueryResult<Answer<Name>, StudioError>
} & {
  [Name in ChangeName as `use${Capitalize<Name>}`]: (
    options?: ChangeOptions<Name>,
  ) => UseMutationResult<Answer<Name>, StudioError, CallArgs<Data<Name>>>
}
