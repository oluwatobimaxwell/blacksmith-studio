import { scaffoldStacksRetrieveOptions, useApiQuery } from '@blacksmith/api'

/**
 * What the CLI can be asked to write.
 *
 * Fetched rather than written out here. The lists are the CLI's own,
 * and a copy in this bundle drifts the day it grows a framework: the
 * copy that drifts is the one offering something `blacksmith init`
 * stops and asks about, and a prompt on a worker is a run that writes
 * nothing and reports success.
 *
 * Static for the life of a deploy, so it is cached hard: two pickers
 * in the same flow ask for it, and neither should wait twice.
 */
export function useScaffoldOptions() {
  return useApiQuery({
    ...scaffoldStacksRetrieveOptions(),
    staleTime: Infinity,
  })
}
