import { Box } from '@chakra-ui/react'
import { Text, Tooltip } from '@blacksmith/ui-kit'
import type { PipelineStep, PipelineStepKey } from './types'

interface StepValueProps {
  step: PipelineStep
  /** The value was opened on GitHub. */
  onLinkOpen?: (key: PipelineStepKey) => void
}

/**
 * The concrete thing at this step, in one line.
 *
 * Always one line: the branch name used to wrap across two lines of
 * monospace in the rail, which made the longest string on the page the
 * least readable thing on it. The full value is a hover away and a
 * click away, and the menu beside it will copy it.
 */
export function StepValue({ step, onLinkOpen }: StepValueProps) {
  const isEmpty = !step.value
  // The two steps whose value is a literal git object read as one.
  const isMono = !isEmpty && (step.key === 'branch' || step.key === 'pr')

  const text = (
    <Text
      as="span"
      fontSize="13px"
      fontFamily={isMono ? 'mono' : 'body'}
      fontWeight={isEmpty ? 400 : 500}
      color={isEmpty ? 'ink.faint' : step.state === 'attention' ? step.tone : 'ink'}
      noOfLines={1}
      wordBreak="break-all"
    >
      {step.value ?? step.placeholder}
    </Text>
  )

  if (isEmpty || !step.href) {
    return (
      <Tooltip label={step.value ?? undefined} openDelay={500}>
        <Box minW={0}>{text}</Box>
      </Tooltip>
    )
  }

  return (
    <Tooltip label={`${step.value} — open on GitHub`} openDelay={400}>
      <Box
        as="a"
        href={step.href}
        target="_blank"
        rel="noreferrer"
        onClick={() => onLinkOpen?.(step.key)}
        minW={0}
        borderRadius="xs"
        transition="color 0.12s ease"
        _hover={{ textDecoration: 'underline' }}
        _focusVisible={{ outline: 'none', boxShadow: 'ring' }}
      >
        {text}
      </Box>
    </Tooltip>
  )
}
