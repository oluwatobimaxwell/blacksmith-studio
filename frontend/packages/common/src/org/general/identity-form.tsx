import { Flex, TextField } from '@blacksmith/ui-kit'
import type { UseOrgGeneralFormResult } from './use-general-form'

export interface IdentityFormProps {
  form: UseOrgGeneralFormResult
}

/**
 * Two editable fields — name + billing email. Kept lean; the
 * read-only metadata (slug, created date) lives in `IdentityMetadata`.
 */
export function IdentityForm({ form }: IdentityFormProps) {
  return (
    <Flex direction="column" gap="md">
      <TextField
        label="Name"
        isRequired
        placeholder="Acme Inc."
        helper="Shown across the admin app and in invite emails."
        error={form.errors.name}
        {...form.register('name')}
      />
      <TextField
        label="Billing email"
        type="email"
        isRequired
        placeholder="billing@acme.example"
        helper="Where invoices, dunning notices, and trial-ending emails are sent."
        error={form.errors.billing_email}
        {...form.register('billing_email')}
      />
    </Flex>
  )
}
