import { useMemo } from 'react'
import { useQueries } from '@tanstack/react-query'
import { projectsDocumentsRetrieveOptions } from '@blacksmith/api'
import { docFormatsLine, docFormatsOf } from '../../utils/doc-formats'

/** The type of each of several docs, read by their ids from the same cache a single doc is read from; one still
 *  loading, or gone, is left out. It changes only when a type does, not each time one of the docs is saved. */
export function useProjectDocFormats(docIds: readonly string[]): ReadonlyMap<string, string> {
  const line = useQueries({
    queries: docIds.map((id) => projectsDocumentsRetrieveOptions({ path: { id } })),
    combine: docFormatsLine,
  })
  return useMemo(() => docFormatsOf(line), [line])
}
