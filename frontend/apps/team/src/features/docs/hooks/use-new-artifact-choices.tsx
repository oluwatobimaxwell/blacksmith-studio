import {
  ArtifactTypeIcon,
  CREATABLE_ARTIFACT_TYPES,
  artifactMark,
  type DocsWriteChoice,
} from '@blacksmith/common/docs-screen'
import { useCreateArtifact } from './use-create-artifact'

/** The types a new artifact on a project can be, as the New menu offers them. Each is made empty at once and opened by
 *  `onCreated` where it was made, to be written in place. */
export function useNewArtifactChoices(projectId: string | undefined, onCreated: (docId: string) => void) {
  const artifact = useCreateArtifact(projectId, onCreated)
  const choices: DocsWriteChoice[] = CREATABLE_ARTIFACT_TYPES.map((format) => ({
    label: `New ${artifactMark(format).label.toLowerCase()}`,
    icon: <ArtifactTypeIcon type={format} />,
    onClick: () => artifact.create(format),
  }))
  return { choices, create: artifact.create, isCreating: artifact.isCreating, creating: artifact.creating }
}
