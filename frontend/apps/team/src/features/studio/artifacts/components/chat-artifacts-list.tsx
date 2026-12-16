import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import { InnerSidebarNote } from '@/shared/components/studio-frame'
import type { ChatArtifact } from '../utils/handed-artifacts'
import { ChatArtifactsSection } from './chat-artifacts-section'

interface Props {
  written: readonly ChatArtifact[]
  handed: readonly ChatArtifact[]
  openKey: string
  onOpen: (key: string) => void
  /** Where one no longer among the project's goes: the Artifacts page. */
  docsHref: string
}

/** This chat's artifacts: those its teammate wrote or changed, then those handed to it, the latest first, each opened
 *  in place; or that it has none. */
export function ChatArtifactsList({ written, handed, ...shown }: Props) {
  if (!written.length && !handed.length) {
    return (
      <InnerSidebarNote>{`No ${ARTIFACT_WORDS.docs} in this chat yet. Drag one onto the chat, or add it from here once open.`}</InnerSidebarNote>
    )
  }
  return (
    <>
      <ChatArtifactsSection title="Written in this chat" artifacts={written} {...shown} />
      <ChatArtifactsSection title="Handed to this chat" artifacts={handed} {...shown} />
    </>
  )
}
