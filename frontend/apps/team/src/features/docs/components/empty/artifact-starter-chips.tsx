import { HStack, Wrap, WrapItem } from '@chakra-ui/react'
import { Spinner, Text } from '@blacksmith/ui-kit'
import { PromptChip } from '@/shared/components/prompt-chip'
import type { ArtifactStartersState } from '../../hooks/use-artifact-starters'
import type { ArtifactStarter } from '../../utils/artifact-starter'

interface Props {
  starters: readonly ArtifactStarter[]
  state: ArtifactStartersState
  justify?: 'center' | 'flex-start'
}

/** The ways to have the agent start an artifact, as chips; once one is asked, that the agent is on it. */
export function ArtifactStarterChips({ starters, state, justify = 'center' }: Props) {
  if (state.asked) {
    return (
      <HStack spacing="xs" justify={justify} color="ink.muted">
        <Spinner size="xs" />
        <Text fontSize="13px" color="inherit">
          Asked the agent for {state.asked.label.toLowerCase()}. It shows here as it is made.
        </Text>
      </HStack>
    )
  }
  if (!state.canAsk) return null
  return (
    <Wrap spacing="xs" justify={justify}>
      {starters.map((starter) => (
        <WrapItem key={starter.label}>
          <PromptChip icon={starter.icon} label={starter.label} onPick={() => state.ask(starter)} />
        </WrapItem>
      ))}
    </Wrap>
  )
}
