import { useParams } from 'react-router-dom'
import { useActiveDoc, useDocDetailsPanel } from '@blacksmith/common/docs-screen'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'

/** One doc, opened beside the sidebar: the doc, whether its details are open, and the docs to go back to once it is
 *  deleted. */
export function useProjectDocPage() {
  const { projectId } = useCurrentProject()
  const p = useBuildPath()
  const { docId } = useParams<{ docId: string }>()
  const { doc, isLoading, errorMessage } = useActiveDoc({ docId, projectId })
  return { doc, isLoading, errorMessage, details: useDocDetailsPanel(), docsHref: p.build(Path.ProjectDocs) }
}
