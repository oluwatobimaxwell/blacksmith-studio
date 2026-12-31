import { artifactStepFormat, isNewArtifact, type ArtifactStep } from '@blacksmith/common'
import { artifactMark } from '@blacksmith/common/docs-screen'
import { useProjectDoc } from '@blacksmith/common/queries/project-docs'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { artifactIdIn } from '../../artifacts/utils/artifact-id-in'
import { useOpenArtifact } from '../../composer/hooks/use-open-artifact'

interface Args {
  projectId: string
  step: ArtifactStep
  /** What its call answered, once it has. */
  answer: string
  isWaiting: boolean
}

/** An artifact the agent wrote or changed, from what its call answered: which (a change names it, a new one's answer
 *  does), as it reads now, with its type's mark (from its tool until it has loaded), and opening it in the Artifacts
 *  tab, or on its page outside the studio. */
export function useArtifactView({ projectId, step, answer, isWaiting }: Args) {
  const p = useBuildPath()
  const openArtifact = useOpenArtifact()
  const docId = step.documentId || artifactIdIn(answer)
  const doc = useProjectDoc(docId || undefined, projectId).data
  const to = docId ? p.build(Path.ProjectDocDetail, { docId }) : undefined
  return {
    title: doc?.title || step.title,
    mark: artifactMark(doc?.format ?? artifactStepFormat(step)),
    isNew: isNewArtifact(step),
    isWaiting,
    /** What it answered when it saved nothing: why. */
    refusal: !isWaiting && !docId ? answer : '',
    open: to ? () => openArtifact({ to }) : undefined,
  }
}

export type ArtifactView = ReturnType<typeof useArtifactView>
