import { HStack } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { TicketSteps } from '../hooks/use-ticket-steps'
import { TicketStepper } from './ticket-stepper'

/** The drawer's title: the ticket's code, and the arrows to the tickets either side of it. */
export function TicketDrawerTitle({ code, steps }: { code: string; steps: TicketSteps }) {
  return (
    <HStack spacing="sm" minW={0}>
      <Text variant="mono" fontSize="13px" color="ink" noOfLines={1}>
        {code}
      </Text>
      <TicketStepper steps={steps} />
    </HStack>
  )
}
