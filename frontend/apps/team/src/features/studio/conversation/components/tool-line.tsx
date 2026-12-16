import { memo } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { ConnectorLogo } from '@/features/connectors'
import { ActivityStepIcon } from '@/shared/components/activity-log'
import type { ToolStep } from '../utils/timeline-types'
import { stepSaid } from '../utils/fold-label'

interface Props {
  step: ToolStep
  /** The call under way: a spinner on it. */
  isActive: boolean
  isSelected: boolean
  onOpen: () => void
}

/** One tool call, as the CLI shows it: a mark, what it did, and what it did it to. Opens in the panel. */
export const ToolLine = memo(function ToolLine({ step, isActive, isSelected, onOpen }: Props) {
  return (
    <Box
      as="button"
      type="button"
      onClick={onOpen}
      display="flex"
      alignItems="center"
      gap="sm"
      w="full"
      minW={0}
      px="sm"
      py="3px"
      borderRadius="sm"
      textAlign="left"
      color="ink.muted"
      bg={isSelected ? 'surface.subtle' : undefined}
      _hover={{ bg: 'surface.subtle', color: 'ink' }}
      _focusVisible={{ outline: '2px solid var(--chakra-colors-accent)', outlineOffset: '1px' }}
      aria-label={stepSaid(step)}
    >
      {step.connector && !isActive ? (
        <ConnectorLogo catalogueKey={step.connector.catalogueKey} size="xs" />
      ) : (
        <ActivityStepIcon kind={step.kind} isActive={isActive} />
      )}
      <Flex align="baseline" gap="xs" minW={0} flex={1}>
        <Text as="span" fontSize="12.5px" color="inherit" flexShrink={0}>
          {step.action}
        </Text>
        {step.target && (
          <Text as="span" fontFamily="mono" fontSize="12px" color="ink.faint" isTruncated title={step.target.full}>
            {step.target.name}
          </Text>
        )}
      </Flex>
    </Box>
  )
})
