import { Flex } from '@chakra-ui/react'
import type { SetupRoute } from '../../utils'
import { SetupStepCard } from './setup-step-card'

/** One route's steps, in order. */
export function SetupRouteSteps({ route }: { route: SetupRoute }) {
  return (
    <Flex direction="column" gap="xl">
      {route.steps.map((step, index) => (
        <SetupStepCard key={step.title} step={step} position={index + 1} />
      ))}
    </Flex>
  )
}
