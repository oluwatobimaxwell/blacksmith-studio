import { Box, HStack, VStack, type BoxProps } from '@chakra-ui/react'
import { Fragment } from 'react'
import { Check } from 'lucide-react'
import { Text } from '../../atoms/text'

export type StepStatus = 'completed' | 'active' | 'pending'

export interface StepIndicatorProps extends Omit<BoxProps, 'children'> {
  steps: string[]
  currentIndex: number
  /** Hide the per-step label text — compact dot-only mode. */
  hideLabels?: boolean
  /** Optional click handler — receives the step index. */
  onStepClick?: (index: number) => void
}

export function StepIndicator({ steps, currentIndex, hideLabels = false, onStepClick, ...rest }: StepIndicatorProps) {
  return (
    <HStack as="ol" align="flex-start" spacing={0} w="full" role="list" {...rest}>
      {steps.map((label, index) => {
        const status: StepStatus = index < currentIndex ? 'completed' : index === currentIndex ? 'active' : 'pending'
        const isLast = index === steps.length - 1
        const isClickable = !!onStepClick && status !== 'pending'

        return (
          <Fragment key={`${label}-${index}`}>
            <VStack
              as="li"
              spacing="xs"
              align="center"
              flexShrink={0}
              cursor={isClickable ? 'pointer' : 'default'}
              onClick={isClickable ? () => onStepClick(index) : undefined}
              role={isClickable ? 'button' : undefined}
              tabIndex={isClickable ? 0 : undefined}
            >
              <StepDot status={status} index={index} />
              {!hideLabels && (
                <Text
                  fontSize="11px"
                  fontWeight={status === 'active' ? 600 : 500}
                  color={status === 'pending' ? 'ink.muted' : 'ink'}
                  textAlign="center"
                  whiteSpace="nowrap"
                >
                  {label}
                </Text>
              )}
            </VStack>
            {!isLast && <StepConnector isCompleted={status === 'completed'} />}
          </Fragment>
        )
      })}
    </HStack>
  )
}

function StepDot({ status, index }: { status: StepStatus; index: number }) {
  const isCompleted = status === 'completed'
  const isActive = status === 'active'

  return (
    <Box
      w="24px"
      h="24px"
      borderRadius="full"
      display="grid"
      placeItems="center"
      fontSize="11px"
      fontWeight={600}
      lineHeight={1}
      transition="all 0.15s ease"
      bg={isCompleted ? 'brand' : isActive ? 'brand.soft' : 'surface.paper'}
      color={isCompleted ? 'brand.contrast' : isActive ? 'brand.text' : 'ink.muted'}
      border="1.5px solid"
      borderColor={isCompleted || isActive ? 'brand' : 'border'}
      boxShadow={isActive ? 'ring' : 'none'}
    >
      {isCompleted ? <Check size={12} strokeWidth={2.5} /> : index + 1}
    </Box>
  )
}

function StepConnector({ isCompleted }: { isCompleted: boolean }) {
  return (
    <Box
      flex={1}
      h="1.5px"
      bg={isCompleted ? 'brand' : 'border'}
      mx="xs"
      mt="11px"
      transition="background 0.2s ease"
      borderRadius="full"
    />
  )
}
