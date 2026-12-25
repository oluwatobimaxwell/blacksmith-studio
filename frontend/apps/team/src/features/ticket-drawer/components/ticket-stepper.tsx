import { HStack } from '@chakra-ui/react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import type { TicketSteps } from '../hooks/use-ticket-steps'
import { stepLabel } from '../utils/step-label'
import { TicketStepButton } from './ticket-step-button'

/** The arrows to the tickets before and after this one on its board. */
export function TicketStepper({ steps }: { steps: TicketSteps }) {
  return (
    <HStack spacing="0">
      <TicketStepButton icon={ChevronUp} label={stepLabel('Previous', steps.previous, '↑')} onStep={steps.toPrevious} />
      <TicketStepButton icon={ChevronDown} label={stepLabel('Next', steps.next, '↓')} onStep={steps.toNext} />
    </HStack>
  )
}
