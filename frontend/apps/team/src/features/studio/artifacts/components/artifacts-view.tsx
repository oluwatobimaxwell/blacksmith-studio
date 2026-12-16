import { SplitScreen, useDisclosure } from '@blacksmith/ui-kit'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import { InnerSidebarToggle } from '@/shared/components/studio-frame'
import { useStudioArtifacts } from '../hooks/use-studio-artifacts'
import { ArtifactReader } from './artifact-reader'
import { ArtifactsPanel } from './artifacts-panel'

interface Props {
  projectId: string
  target: StudioSubject
}

/** A chat's Artifacts tab: the artifact open, written in place, with the project's artifacts in a panel beside it, as wide
 *  as it is dragged, or folded away. */
export function ArtifactsView({ projectId, target }: Props) {
  const artifacts = useStudioArtifacts(projectId, target)
  const panel = useDisclosure({ defaultIsOpen: true })
  return (
    <SplitScreen
      isOpen={panel.isOpen}
      right={<ArtifactsPanel artifacts={artifacts} onFold={panel.onClose} />}
      rightWidth="300px"
      rightBg="surface.canvas"
      resizable
      minRightWidth={240}
      maxRightWidth="50%"
      minContentWidth={360}
      persistWidthKey="studio:artifacts-panel-width"
    >
      <ArtifactReader
        projectId={projectId}
        artifacts={artifacts}
        barEnd={
          !panel.isOpen && (
            <InnerSidebarToggle
              isCollapsed
              onToggle={panel.onOpen}
              side="right"
              label={`Show the ${ARTIFACT_WORDS.docs}`}
            />
          )
        }
      />
    </SplitScreen>
  )
}
