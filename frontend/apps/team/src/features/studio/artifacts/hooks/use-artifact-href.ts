import { useCallback } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

/** An artifact's own page, by its id. */
export function useArtifactHref() {
  const p = useBuildPath()
  return useCallback((doc: Pick<ProjectDocument, 'id'>) => p.build(Path.ProjectDocDetail, { docId: doc.id }), [p])
}
