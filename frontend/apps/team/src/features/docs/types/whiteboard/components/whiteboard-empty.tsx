import { Center, HStack, VStack } from '@chakra-ui/react'
import { Spinner, Text } from '@blacksmith/ui-kit'
import { artifactMotion } from '../../../utils/artifact-motion'
import type { WhiteboardTipState } from '../hooks/use-whiteboard-tip'
import { WhiteboardTipLine } from './whiteboard-tip-line'

/** Over an empty board, letting drawing through: a small example played in turn, and a tip to ask the agent for one
 *  like it. Gone with the first shape. */
export function WhiteboardEmpty({ tip }: { tip: WhiteboardTipState }) {
  const { Example } = tip.tip
  return (
    <Center position="absolute" inset={0} pb="96px" pointerEvents="none">
      <VStack spacing="lg" animation={artifactMotion.rise}>
        <Example />
        {tip.isAsked ? (
          <HStack spacing="xs" color="ink.muted">
            <Spinner size="xs" />
            <Text fontSize="15px" color="inherit">
              The agent is drawing it.
            </Text>
          </HStack>
        ) : (
          <WhiteboardTipLine tip={tip} />
        )}
      </VStack>
    </Center>
  )
}
