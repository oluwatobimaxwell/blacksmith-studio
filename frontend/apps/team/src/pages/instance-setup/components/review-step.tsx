import { VStack } from '@chakra-ui/react'
import { Rocket } from 'lucide-react'
import { Alert, Button, Flex, RecordFrame, Skeleton, Text } from '@blacksmith/ui-kit'
import { useSetupReview } from '@/api/hooks/instance'
import { useFinish, type OwnerCredentials } from '../hooks'
import { missingStepsLine, reviewSteps, unpassedChecks } from '../utils'
import { CheckGroups } from './check-groups'
import { FeaturesOff } from './features-off'
import { ReviewStepRow } from './review-step-row'
import { StepActions } from './step-actions'
import { StepHeading } from './step-heading'

interface Props {
  code: string
  index: number
  owner: OwnerCredentials | null
  onBack?: () => void
  onEdit: (index: number) => void
}

/** Every step on one page, each with the way back to it, what still needs the server's attention, and Finish setup. */
export function ReviewStep({ code, index, owner, onBack, onEdit }: Props) {
  const review = useSetupReview(code)
  const finish = useFinish(code, owner)
  const attention = review.data ? unpassedChecks(review.data.checks) : []
  return (
    <VStack align="stretch" spacing="xl">
      <StepHeading
        index={index}
        title="Review and finish"
        description="Check each step below. Finish setup runs the required checks once more, then opens your workspace."
      />
      {!review.data ? (
        <Skeleton h="320px" borderRadius="xl" />
      ) : (
        <Flex direction="column" gap="xl" w="full">
          {review.data.missing_steps.length > 0 && (
            <Alert intent="warning">{missingStepsLine(review.data.missing_steps)}</Alert>
          )}
          <RecordFrame borderRadius="xl" overflow="hidden">
            {reviewSteps(review.data).map((step) => (
              <ReviewStepRow key={step.key} step={step} onEdit={onEdit} />
            ))}
          </RecordFrame>
          {attention.length > 0 && (
            <Flex direction="column" gap="sm">
              <Text variant="eyebrow">Needs attention on the server</Text>
              <CheckGroups checks={attention} />
            </Flex>
          )}
          <FeaturesOff lines={review.data.features_off} />
          {finish.error && <Alert intent="danger">{finish.error}</Alert>}
          <StepActions onBack={onBack}>
            <Button
              variant="primary"
              leftIcon={<Rocket size={14} aria-hidden />}
              onClick={finish.run}
              isDisabled={!review.data.can_finish}
              isLoading={finish.isFinishing}
            >
              Finish setup
            </Button>
          </StepActions>
        </Flex>
      )}
    </VStack>
  )
}
