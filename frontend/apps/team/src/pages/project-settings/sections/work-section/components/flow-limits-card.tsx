import { VStack } from '@chakra-ui/react'
import { Alert, Button, Divider, SettingsCard, SwitchField } from '@blacksmith/ui-kit'
import type { FlowLimitsForm } from '../hooks'
import { AUTO_PULL_HELPER, FLOW_LIMITS_DESCRIPTION } from '../utils'
import { FlowLimitField } from './flow-limit-field'

/** A Flow project's limits, one per stage, and whether Build fills on its own: changed by somebody who plans its
 *  work and read by everyone else. */
export function FlowLimitsCard({ form }: { form: FlowLimitsForm }) {
  return (
    <SettingsCard
      title="Stage limits"
      description={
        form.mayPlan
          ? `${FLOW_LIMITS_DESCRIPTION} Left on Auto, a stage follows the size of the team.`
          : `${FLOW_LIMITS_DESCRIPTION} Somebody who plans the work on this project can change these.`
      }
    >
      {form.loadError ? (
        <VStack align="start" spacing="md">
          <Alert intent="danger" title="Couldn't read the limits">
            {form.loadError}
          </Alert>
          <Button variant="secondary" size="sm" onClick={form.retry}>
            Try again
          </Button>
        </VStack>
      ) : (
        <VStack align="stretch" spacing="md">
          {form.isStale && (
            <Alert intent="warning" title="These may be out of date">
              The limits couldn't be read again just now.
            </Alert>
          )}
          <VStack align="stretch" spacing={0} divider={<Divider />}>
            {form.fields.map((field) => (
              <FlowLimitField key={field.key} field={field} isDisabled={!form.canEdit} />
            ))}
          </VStack>
          <Divider />
          <SwitchField
            label="Pull into Build automatically"
            helper={AUTO_PULL_HELPER}
            isChecked={form.autoPull.value}
            onChange={(event) => form.autoPull.set(event.target.checked)}
            isDisabled={!form.canEdit}
          />
        </VStack>
      )}
    </SettingsCard>
  )
}
