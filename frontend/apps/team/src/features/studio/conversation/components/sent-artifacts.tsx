import { Box } from '@chakra-ui/react'
import { ReferenceStrip } from '@blacksmith/ui-kit'
import type { MessageDoc } from '@blacksmith/common/docs-screen'
import { useSentArtifacts } from '../hooks/use-sent-artifacts'

interface Props {
  docs: readonly MessageDoc[]
  /** Fainter while the message is on its way. */
  isSending?: boolean
}

/** The artifacts a message handed to the teammate, as cards above its words, each naming its type and opening in
 *  the Artifacts tab. */
export function SentArtifacts({ docs, isSending = false }: Props) {
  const references = useSentArtifacts(docs)
  return (
    <Box opacity={isSending ? 0.7 : 1} transition="opacity 0.2s ease">
      <ReferenceStrip references={references} isOwn hasFollowingText={false} />
    </Box>
  )
}
