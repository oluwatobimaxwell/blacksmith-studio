import type { QueryClient } from '@tanstack/react-query'
import type { DocLibrary, PaginatedProjectDocumentList, ProjectDocument } from '@blacksmith/api'

/** The reads that list a project's docs whole: its lists and its library. */
const LISTS = [{ _id: 'projectsDocumentsList' }, { _id: 'projectsDocumentsLibraryRetrieve' }]

/** A doc as a list or the library already read it, for it to open with while its own read is on its way. */
export function listedDoc(queryClient: QueryClient, docId: string): ProjectDocument | undefined {
  for (const queryKey of LISTS) {
    for (const [, data] of queryClient.getQueriesData<PaginatedProjectDocumentList | DocLibrary>({
      queryKey: [queryKey],
    })) {
      const docs = data && ('results' in data ? data.results : data.documents)
      const doc = docs?.find((listed) => listed.id === docId)
      if (doc) return doc
    }
  }
  return undefined
}
