import { Box, VStack } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { DeployStage } from '../utils/deploy-stages'
import { StageMark } from './stage-mark'

interface Props {
  stages: DeployStage[]
  /** Down a line, the default, or across one. */
  direction?: 'down' | 'across'
}

/** A deploy's stages down or across a line, each marked done, under way, failed or still to come. */
export function StageStepper({ stages, direction = 'down' }: Props) {
  const isAcross = direction === 'across'
  return (
    <Flex
      as="ol"
      direction={isAcross ? 'row' : 'column'}
      align={isAcross ? 'center' : 'stretch'}
      wrap={isAcross ? 'wrap' : undefined}
      gap={isAcross ? 'sm' : 0}
      listStyleType="none"
      aria-label="Deploy stages"
    >
      {stages.map((stage, index) => {
        const isLast = index === stages.length - 1
        const line = stage.status === 'done' ? 'success' : 'border.subtle'
        const label = (
          <Text
            fontSize="13px"
            pt={isAcross ? 0 : '1px'}
            fontWeight={stage.status === 'waiting' ? 400 : 500}
            color={stage.status === 'waiting' ? 'ink.faint' : 'ink'}
            whiteSpace="nowrap"
          >
            {stage.label}
          </Text>
        )
        return isAcross ? (
          <Flex as="li" key={stage.key} align="center" gap="xs">
            <StageMark stage={stage} />
            {label}
            {!isLast && <Box w="20px" h="1px" bg={line} ml="xs" />}
          </Flex>
        ) : (
          <Flex as="li" key={stage.key} gap="sm" minH="32px">
            <VStack spacing={0} flexShrink={0}>
              <StageMark stage={stage} />
              {!isLast && <Box flex={1} w="1px" my="2px" bg={line} />}
            </VStack>
            {label}
          </Flex>
        )
      })}
    </Flex>
  )
}
