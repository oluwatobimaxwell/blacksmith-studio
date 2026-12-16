import { Text } from '@blacksmith/ui-kit'
import type { DocRef } from '@blacksmith/common/docs-screen'
import { useOpenArtifact } from '@/features/studio/composer/hooks/use-open-artifact'
import { ChipOpener } from '@/features/studio/composer/components/chip-opener'
import { ComposerChip } from '@/features/studio/composer/components/composer-chip'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import { artifactIcon } from '@/features/studio/artifacts/utils/artifact-icon'

interface Props {
  doc: DocRef
  onRemove: () => void
}

/** A doc dropped on the chat, waiting to go with the next message. Pressed, it opens the doc: in the studio's Artifacts
 *  tab, or on its page. */
export function DocChip({ doc, onRemove }: Props) {
  const openArtifact = useOpenArtifact()
  const Icon = artifactIcon(doc)
  return (
    <ComposerChip tooltip={doc.title} onRemove={onRemove} removeLabel={`Remove ${ARTIFACT_WORDS.doc} ${doc.title}`}>
      <ChipOpener onOpen={() => openArtifact(doc)} label={`Open ${ARTIFACT_WORDS.doc} ${doc.title}`}>
        <Icon size={12} aria-hidden />
        <Text as="span" className="chip-name" fontSize="12px" color="ink" noOfLines={1} minW={0}>
          {doc.title}
        </Text>
      </ChipOpener>
    </ComposerChip>
  )
}
