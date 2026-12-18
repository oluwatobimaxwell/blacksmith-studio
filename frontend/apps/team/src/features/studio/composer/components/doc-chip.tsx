import { AttachmentCard, IconTile } from '@blacksmith/ui-kit'
import type { DocRef } from '@blacksmith/common/docs-screen'
import { ARTIFACT_WORDS, artifactMark } from '@blacksmith/common/docs-screen'
import { useOpenArtifact } from '@/features/studio/composer/hooks/use-open-artifact'

interface Props {
  doc: DocRef
  onRemove: () => void
}

/** A doc dropped on the chat, waiting to go with the next message. Pressed, it opens the doc: in the studio's Artifacts
 *  tab, or on its page. */
export function DocChip({ doc, onRemove }: Props) {
  const openArtifact = useOpenArtifact()
  const mark = artifactMark(doc.format)
  return (
    <AttachmentCard
      mark={<IconTile icon={mark.icon} color={mark.color} />}
      title={doc.title}
      meta={mark.label}
      tooltip={doc.title}
      onOpen={() => openArtifact(doc)}
      openLabel={`Open ${ARTIFACT_WORDS.doc} ${doc.title}`}
      onRemove={onRemove}
      removeLabel={`Remove ${ARTIFACT_WORDS.doc} ${doc.title}`}
    />
  )
}
