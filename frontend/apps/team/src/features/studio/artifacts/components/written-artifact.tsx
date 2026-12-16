import type { ReactNode } from 'react'
import { ARTIFACT_WORDS, DocMark, useActiveDoc } from '@blacksmith/common/docs-screen'
import {
  ArtifactBarProvider,
  ArtifactBarSlot,
  ArtifactSaveStatus,
  DocPageBody,
  DocViewerFrame,
} from '@/features/docs/components'
import { ArtifactBar } from './artifact-bar'

interface Props {
  projectId: string
  id: string
  onClose: () => void
  barEnd?: ReactNode
}

/** An artifact written here, open in the Artifacts tab as on its own page: written in place in its type's editor, or
 *  its file edge to edge, where saving it is in the bar over it. Asking the agent from inside it is done there, off the chat. */
export function WrittenArtifact({ projectId, id, onClose, barEnd }: Props) {
  const { doc, isLoading, errorMessage } = useActiveDoc({ docId: id, projectId })
  return (
    <ArtifactBarProvider>
      <ArtifactBar
        title={doc?.title ?? ARTIFACT_WORDS.Document}
        icon={doc && <DocMark doc={doc} size="xs" />}
        status={
          <>
            {doc && <ArtifactSaveStatus artifactId={doc.id} />}
            <ArtifactBarSlot />
          </>
        }
        onClose={onClose}
        end={barEnd}
      />
      <DocViewerFrame>
        <DocPageBody doc={doc} isLoading={isLoading} errorMessage={errorMessage} />
      </DocViewerFrame>
    </ArtifactBarProvider>
  )
}
