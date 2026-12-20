import type { UseQueryOptions } from '@tanstack/react-query'

/** One read of a codebase, whichever endpoint answers it: the key is each endpoint's own, so it is left open here. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type CodebaseQuery<T> = UseQueryOptions<T, Error, T, any>
