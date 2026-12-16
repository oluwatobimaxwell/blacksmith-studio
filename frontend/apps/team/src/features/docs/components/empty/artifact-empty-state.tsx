import type { ReactNode } from 'react'
import { VStack, type StackProps } from '@chakra-ui/react'
import { Heading, IconTile, Text } from '@blacksmith/ui-kit'
import { artifactMark } from '@blacksmith/common/docs-screen'
import type { ArtifactStartersState } from '../../hooks/use-artifact-starters'
import { artifactMotion } from '../../utils/artifact-motion'
import type { ArtifactStarter } from '../../utils/artifact-starter'
import { ArtifactStarterChips } from './artifact-starter-chips'

interface Props extends Omit<StackProps, 'title'> {
  /** The artifact's type, whose mark heads it. */
  format: string
  title: string
  description: string
  starters: readonly ArtifactStarter[]
  state: ArtifactStartersState
  /** Starting it by hand, in the type's own way. */
  action?: ReactNode
}

/** An artifact with nothing in it yet: its type's mark, what goes in it, the agent's ways to start it, and starting it
 *  by hand. Each type says its own words and starters. */
export function ArtifactEmptyState({ format, title, description, starters, state, action, ...rest }: Props) {
  const mark = artifactMark(format)
  return (
    <VStack spacing="md" maxW="560px" mx="auto" textAlign="center" animation={artifactMotion.rise} {...rest}>
      <IconTile icon={mark.icon} color={mark.color} size="lg" borderRadius="xl" />
      <VStack spacing="xs">
        <Heading size="md">{title}</Heading>
        <Text variant="muted">{description}</Text>
      </VStack>
      <ArtifactStarterChips starters={starters} state={state} />
      {action}
    </VStack>
  )
}
