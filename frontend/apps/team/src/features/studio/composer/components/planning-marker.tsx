import { ListChecks } from 'lucide-react'
import { Flex, Text } from '@blacksmith/ui-kit'

/** Above the composer while the teammate plans under `/plan`: it reads and changes nothing until the plan is approved. */
export function PlanningMarker() {
  return (
    <Flex align="center" gap="xs" px="sm" color="ink.muted">
      <ListChecks size={13} aria-hidden />
      <Text as="span" fontSize="12px" color="ink.muted">
        Planning: nothing changes until you approve the plan.
      </Text>
    </Flex>
  )
}
