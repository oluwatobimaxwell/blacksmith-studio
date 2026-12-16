import { Box } from '@chakra-ui/react'
import { Flex, Text, type ActionMenuItem } from '@blacksmith/ui-kit'
import { StepMarker } from '@blacksmith/common/workstrip'
import type { PipelineStep } from '../../utils'
import { DevelopmentValue } from './development-value'

interface Props {
  step: PipelineStep
  menu?: ActionMenuItem[]
  /** The last on the track, with no line down to another. */
  isLast: boolean
}

/** One step down the ticket's development track: its marker, done, current or still to come, joined to the next by a
 *  line, green once passed; its name, small, over its value. */
export function DevelopmentStepRow({ step, menu, isLast }: Props) {
  return (
    <Flex as="li" gap="sm" minW={0}>
      <Flex direction="column" align="center" flexShrink={0}>
        <StepMarker state={step.state} tone={step.tone} isLive={step.isLive} isCalm />
        {!isLast && (
          <Box flex={1} w="1px" minH="12px" my="2px" bg={step.state === 'done' ? 'success' : 'border.subtle'} />
        )}
      </Flex>
      <Flex direction="column" gap="1px" minW={0} flex={1} pb={isLast ? 0 : 'md'} pt="2px">
        <Text as="span" fontSize="11.5px" color="ink.faint">
          {step.label}
        </Text>
        <DevelopmentValue step={step} menu={menu} />
      </Flex>
    </Flex>
  )
}
