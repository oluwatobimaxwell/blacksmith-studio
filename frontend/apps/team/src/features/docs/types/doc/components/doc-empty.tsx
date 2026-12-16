import { VStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { ArtifactStarterChips } from '../../../components/empty/artifact-starter-chips'
import type { ArtifactStartersState } from '../../../hooks/use-artifact-starters'
import { artifactMotion } from '../../../utils/artifact-motion'
import { DOC_STARTERS } from '../utils/doc-starters'

/** Under an empty doc's first line, where writing starts: the agent's ways to start it instead. */
export function DocEmpty({ starters }: { starters: ArtifactStartersState }) {
  if (!starters.canAsk && !starters.asked) return null
  return (
    <VStack align="stretch" spacing="sm" pt="md" animation={artifactMotion.rise}>
      {!starters.asked && (
        <Text fontSize="13px" color="ink.faint">
          Start writing, or have the agent draft
        </Text>
      )}
      <ArtifactStarterChips starters={DOC_STARTERS} state={starters} justify="flex-start" />
    </VStack>
  )
}
