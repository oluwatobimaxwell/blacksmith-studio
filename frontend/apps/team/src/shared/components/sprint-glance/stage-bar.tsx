import { Box, useToken } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { StatusShare } from '@/shared/utils'

interface Props {
  stages: StatusShare[]
  /** The bar alone, where a line beside it already says how the work stands; each stage and its count on hover. */
  isBare?: boolean
}

/** The sprint's tasks as one bar split by where they stand, each stage and its count under it. */
export function StageBar({ stages, isBare = false }: Props) {
  const shown = stages.filter((stage) => stage.value > 0)
  const total = shown.reduce((sum, stage) => sum + stage.value, 0)
  const colors = useToken(
    'colors',
    shown.map((stage) => stage.color),
  )
  const label = shown.map((stage) => `${stage.value} ${stage.label.toLowerCase()}`).join(', ')
  return (
    <Flex direction="column" gap="sm">
      <Flex
        role="img"
        aria-label={`${total} tasks: ${label}`}
        title={isBare ? label : undefined}
        h="8px"
        gap="2px"
        borderRadius="full"
        overflow="hidden"
        bg="surface.subtle"
      >
        {shown.map((stage, index) => (
          <Box key={stage.id} w={`${(stage.value / Math.max(total, 1)) * 100}%`} bg={colors[index]} />
        ))}
      </Flex>
      {!isBare && (
        <Flex wrap="wrap" columnGap="md" rowGap="2px">
          {shown.map((stage, index) => (
            <Flex key={stage.id} align="center" gap="6px">
              <Box w="7px" h="7px" borderRadius="2px" bg={colors[index]} aria-hidden />
              <Text as="span" fontSize="12px" color="ink.muted">
                {stage.label}
              </Text>
              <Text as="span" fontSize="12px" color="ink.subtle" sx={{ fontVariantNumeric: 'tabular-nums' }}>
                {stage.value}
              </Text>
            </Flex>
          ))}
        </Flex>
      )}
    </Flex>
  )
}
