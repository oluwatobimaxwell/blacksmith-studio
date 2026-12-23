import { VStack } from '@chakra-ui/react'
import type { Project } from '@blacksmith/api'
import { Alert, Button, SettingsCard, SettingsSaveBar, SettingsSectionPage } from '@blacksmith/ui-kit'
import { useFlowSettingsForm } from '../hooks'
import { FLOW_DESCRIPTION } from '../utils'
import { FlowLimitField } from './flow-limit-field'

/** A Flow project's limits, one per stage, changed by somebody who plans its work and read by everyone else. */
export function FlowSettingsEditor({ project }: { project: Project }) {
  const form = useFlowSettingsForm(project)
  return (
    <SettingsSectionPage title="Flow" description={FLOW_DESCRIPTION} isLoading={form.isLoading}>
      <SettingsCard
        title="Limits"
        description={
          form.canEdit
            ? 'Fix a number to hold a stage to it, whatever the size of the team.'
            : 'Somebody who plans the work on this project can change these.'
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
            {form.fields.map((field) => (
              <FlowLimitField key={field.key} field={field} isDisabled={!form.canEdit} />
            ))}
          </VStack>
        )}
      </SettingsCard>
      {form.canEdit && (
        <SettingsSaveBar
          isFloating
          isDirty={form.isDirty}
          isValid
          isSubmitting={form.isSubmitting}
          onSave={form.submit}
          onDiscard={form.discard}
        />
      )}
    </SettingsSectionPage>
  )
}
