import { useNavigate } from 'react-router-dom'
import { useNewArtifactChoices } from '@/features/docs'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'

/** A new artifact made from the Artifacts page: made empty at once, then opened on its own page to be written. */
export function useNewArtifact() {
  const { projectId } = useCurrentProject()
  const p = useBuildPath()
  const navigate = useNavigate()
  return useNewArtifactChoices(projectId, (docId) => navigate(p.build(Path.ProjectDocDetail, { docId })))
}
