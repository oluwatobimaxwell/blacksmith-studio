import { createElement } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { PULL_REQUEST_LOOK } from '@/shared/utils/pull-request-look'
import type { PipelineStep as Step } from '../../utils'

interface Props {
  step: Step
  isSelected: boolean
  onSelect: () => void
}

/** One step of the review road: its mark and name, how many stand there, lit in its colour when any do; picking it
 *  narrows the list to them. */
export function PipelineStep({ step, isSelected, onSelect }: Props) {
  const look = PULL_REQUEST_LOOK[step.state]
  const isEmpty = step.count === 0
  return (
    <Flex
      as="button"
      type="button"
      onClick={onSelect}
      disabled={isEmpty}
      aria-pressed={isSelected}
      direction="column"
      align="flex-start"
      gap="xs"
      flex={1}
      minW={0}
      p="md"
      borderRadius="lg"
      borderWidth="1px"
      borderColor={isSelected ? look.color : 'border.subtle'}
      bg={isSelected ? 'surface.subtle' : 'transparent'}
      opacity={isEmpty ? 0.5 : 1}
      cursor={isEmpty ? 'default' : 'pointer'}
      textAlign="left"
      transition="border-color 0.16s ease, background 0.16s ease"
      _hover={isEmpty ? undefined : { bg: 'surface.subtle' }}
      _focusVisible={{ outline: '2px solid', outlineColor: 'focus', outlineOffset: '2px' }}
    >
      <Flex align="center" gap="xs" color={isEmpty ? 'ink.faint' : look.color}>
        {createElement(look.icon, { size: 14, 'aria-hidden': true })}
        <Text as="span" fontSize="12.5px" color="ink.muted" noOfLines={1}>
          {step.label}
        </Text>
      </Flex>
      <Text
        as="span"
        fontSize="26px"
        fontWeight={600}
        letterSpacing="-0.03em"
        color={isEmpty ? 'ink.faint' : 'ink'}
        sx={{ fontVariantNumeric: 'tabular-nums' }}
      >
        {step.count}
      </Text>
    </Flex>
  )
}
