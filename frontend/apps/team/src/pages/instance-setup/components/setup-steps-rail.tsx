import { Fragment } from 'react'
import { Box, VStack } from '@chakra-ui/react'
import { Check } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'
import { SETUP_STEPS, stepIsDone } from '../utils'

interface Props {
  current: number
  stepsDone: string[]
  /** The steps setup cannot finish without; the rest are marked optional. */
  requiredSteps: string[]
  /** The furthest step that can be opened. */
  reachableIndex: number
  onSelect?: (index: number) => void
}

/** The wizard's steps down the side, in their phases: the ones done ticked, the one open marked, the optional ones
 *  said so. */
export function SetupStepsRail({ current, stepsDone, requiredSteps, reachableIndex, onSelect }: Props) {
  return (
    <VStack as="nav" aria-label="Setup steps" align="stretch" spacing="xs">
      {SETUP_STEPS.map((step, index) => {
        const isDone = stepIsDone(step.key, stepsDone) && index !== current
        const isCurrent = index === current
        const canOpen = !!onSelect && index > 0 && index <= reachableIndex && !isCurrent
        const isOptional =
          requiredSteps.length > 0 && index > 0 && step.key !== 'review' && !requiredSteps.includes(step.key)
        const startsPhase = index === 0 || SETUP_STEPS[index - 1]?.phase !== step.phase
        return (
          <Fragment key={step.key}>
            {startsPhase && (
              <Text variant="eyebrow" px="sm" pt={index === 0 ? 0 : 'lg'} pb="xs" color="ink.faint">
                {step.phase}
              </Text>
            )}
            <Flex
              as={canOpen ? 'button' : 'div'}
              onClick={canOpen ? () => onSelect(index) : undefined}
              align="center"
              gap="sm"
              px="sm"
              py="6px"
              borderRadius="md"
              textAlign="left"
              bg={isCurrent ? 'surface.subtle' : undefined}
              _hover={canOpen ? { bg: 'surface.subtle' } : undefined}
              transition="background 0.15s ease"
              aria-current={isCurrent ? 'step' : undefined}
            >
              <Box
                display="grid"
                placeItems="center"
                w="20px"
                h="20px"
                flexShrink={0}
                borderRadius="full"
                fontSize="11px"
                fontWeight="semibold"
                borderWidth="1px"
                borderColor={isDone ? 'success' : isCurrent ? 'brand' : 'border.subtle'}
                bg={isDone ? 'success' : isCurrent ? 'brand' : undefined}
                color={isDone || isCurrent ? 'white' : 'ink.muted'}
              >
                {isDone ? <Check size={11} strokeWidth={3} aria-hidden /> : index + 1}
              </Box>
              <Text
                fontSize="sm"
                flex={1}
                fontWeight={isCurrent ? 'semibold' : 'normal'}
                color={isCurrent ? 'ink.text' : isDone ? 'ink.text' : 'ink.muted'}
              >
                {step.label}
              </Text>
              {isOptional && (
                <Text fontSize="11px" color="ink.faint">
                  Optional
                </Text>
              )}
            </Flex>
          </Fragment>
        )
      })}
    </VStack>
  )
}
