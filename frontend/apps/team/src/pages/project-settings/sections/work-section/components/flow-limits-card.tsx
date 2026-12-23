import { VStack } from '@chakra-ui/react'
import { Divider, SettingsCard } from '@blacksmith/ui-kit'
import type { FlowLimitsForm } from '../hooks'
import { FLOW_LIMITS_DESCRIPTION } from '../utils'
import { FlowLimitField } from './flow-limit-field'

/** A Flow project's limits, one per stage, changed by somebody who plans its work and read by everyone else. */
export function FlowLimitsCard({ form }: { form: FlowLimitsForm }) {
  return (
    <SettingsCard
      title="Stage limits"
      description={
        form.canEdit
          ? `${FLOW_LIMITS_DESCRIPTION} Left on Auto, a stage follows the size of the team.`
          : `${FLOW_LIMITS_DESCRIPTION} Somebody who plans the work on this project can change these.`
      }
    >
      <VStack align="stretch" spacing={0} divider={<Divider />}>
        {form.fields.map((field) => (
          <FlowLimitField key={field.key} field={field} isDisabled={!form.canEdit} />
        ))}
      </VStack>
    </SettingsCard>
  )
}
