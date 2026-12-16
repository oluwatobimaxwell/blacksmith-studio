import { Box } from '@chakra-ui/react'
import { Button, Flex, Text } from '@blacksmith/ui-kit'
import { REVIEW_STATE_LOOK, SETUP_STEPS, type ReviewStep } from '../utils'

interface Props {
  step: ReviewStep
  onEdit: (index: number) => void
}

/** One step in the review: what it holds, or that it is still to do or skipped, and the way back to it. */
export function ReviewStepRow({ step, onEdit }: Props) {
  const { icon: StepIcon, label } = SETUP_STEPS[step.index]!
  const { icon: StateIcon, color, line } = REVIEW_STATE_LOOK[step.state]
  return (
    <Flex align="center" gap="md" px="lg" py="md">
      <Flex
        boxSize="32px"
        flexShrink={0}
        align="center"
        justify="center"
        borderRadius="md"
        bg="surface.subtle"
        color="ink.muted"
      >
        <StepIcon size={16} aria-hidden />
      </Flex>
      <Box flex={1} minW={0}>
        <Text fontSize="sm" fontWeight="semibold">
          {label}
        </Text>
        <Text fontSize="sm" variant="muted" noOfLines={1}>
          {step.summary || line}
        </Text>
      </Box>
      <Box color={color} display="flex" aria-label={line}>
        <StateIcon size={18} aria-hidden />
      </Box>
      <Button variant={step.state === 'missing' ? 'secondary' : 'subtle'} size="sm" onClick={() => onEdit(step.index)}>
        {step.state === 'missing' ? 'Finish it' : 'Edit'}
      </Button>
    </Flex>
  )
}
