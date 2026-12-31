import { useFormState } from 'react-hook-form'
import { VStack } from '@chakra-ui/react'
import { Text, TextField } from '@blacksmith/ui-kit'
import type { WorkspaceSetupFormModel } from '../hooks'
import { HandoffNote } from './handoff-note'

interface Props {
  setup: WorkspaceSetupFormModel
}

/** What a kind of workspace needs: where it continues, why it has no trial, and its name and billing email. */
export function KindDetails({ setup }: Props) {
  const { register, control } = setup.form
  // Subscribed, not read off the form: the form changes these in place, which React does not see.
  const formState = useFormState({ control })
  const { title, naming } = setup.kindOption

  return (
    <VStack align="stretch" spacing="md">
      {setup.elsewhere && <HandoffNote kindTitle={title} host={setup.elsewhere.host} />}
      {setup.trialNote && (
        <Text variant="muted" fontSize="13px">
          {setup.trialNote}
        </Text>
      )}
      {setup.needsDetails && naming && (
        <>
          <TextField
            label="Name"
            helper={naming.helper}
            placeholder={naming.placeholder}
            isRequired
            autoFocus
            error={formState.errors.name?.message}
            {...register('name')}
          />
          <TextField
            label="Billing email"
            helper="Invoices and receipts go here."
            type="email"
            placeholder="billing@example.com"
            isRequired
            error={formState.errors.billingEmail?.message}
            {...register('billingEmail')}
          />
        </>
      )}
    </VStack>
  )
}
