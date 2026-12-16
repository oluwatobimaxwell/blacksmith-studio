import { Box } from '@chakra-ui/react'
import { ReferenceStrip, Text } from '@blacksmith/ui-kit'
import { ARTIFACT_WORDS } from '@blacksmith/common/docs-screen'
import type { ArtifactView } from '../../hooks/use-artifact-view'

interface Props {
  callRef: string
  artifact: ArtifactView
}

/** The artifact as a card in the turn, as the chat shows the ones handed to it: written or changed, opening in the
 *  Artifacts tab; or, when it saved nothing, why. */
export function ArtifactStepView({ callRef, artifact }: Props) {
  if (artifact.refusal) {
    return (
      <Text fontSize="13px" color="ink.muted">
        {artifact.refusal}
      </Text>
    )
  }
  const doing = artifact.isNew ? 'Writing' : 'Changing'
  const done = artifact.isNew ? `Wrote ${ARTIFACT_WORDS.aDoc}` : `Changed ${ARTIFACT_WORDS.aDoc}`
  return (
    <Box>
      <ReferenceStrip
        isOwn={false}
        hasFollowingText={false}
        references={[
          {
            id: callRef,
            title: artifact.title || ARTIFACT_WORDS.Document,
            detail: artifact.isWaiting ? `${doing}…` : done,
            kind: 'doc',
            mark: artifact.mark,
            onOpen: artifact.open,
          },
        ]}
      />
    </Box>
  )
}
