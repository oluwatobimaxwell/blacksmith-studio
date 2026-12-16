import { useQuery } from '@tanstack/react-query'
import type { ProjectDocument } from '@blacksmith/api'
import { fetchText } from '../../utils/fetch-text'

/** Where an artifact's file text is kept: by the artifact and its version, not its link, which is signed afresh on
 *  every read. A save that knows the text it put in storage keeps it here under the new version, so it is not read
 *  back. */
export function artifactFileTextKey(doc: Pick<ProjectDocument, 'id' | 'updated_at'>) {
  return ['artifact-file-text', doc.id, doc.updated_at] as const
}

/** The text of the file an artifact keeps, such as a page's HTML, read straight from storage. While a newer version
 *  of the same artifact is read, the one before stays, so nothing on screen falls back to loading. Nothing is read for
 *  one with no file. */
export function useArtifactFileText(doc: ProjectDocument | undefined) {
  const url = doc?.file_url ?? ''
  return useQuery({
    queryKey: artifactFileTextKey(doc ?? { id: '', updated_at: '' }),
    queryFn: () => fetchText(url),
    enabled: !!url,
    staleTime: Infinity,
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === doc?.id ? previous : undefined),
  })
}
