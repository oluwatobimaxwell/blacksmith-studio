import { VStack } from '@chakra-ui/react'
import { TextField, TextareaField } from '@blacksmith/ui-kit'
import type { UseGeneralFormResult } from '../hooks/use-general-form'

interface IdentityFormProps {
  form: UseGeneralFormResult
}

export function IdentityForm({ form }: IdentityFormProps) {
  return (
    <VStack as="form" align="stretch" spacing="lg" onSubmit={(e) => e.preventDefault()}>
      <TextField
        label="Name"
        helper="Shown across the app."
        placeholder="e.g. Atlas"
        isRequired
        error={form.errors.name}
        {...form.register('name')}
      />
      <TextareaField
        label="Description"
        helper="What this project is about, in a line or two. The team reads it to plan the work."
        placeholder="A sprint-planning tool for two-person engineering teams…"
        rows={4}
        error={form.errors.description}
        {...form.register('description')}
      />
      <TextField
        label="Code"
        helper="Short handle used in URLs, breadcrumbs, and sprint codes. 2–12 uppercase letters, digits or underscores."
        placeholder="ATLAS"
        fontFamily="mono"
        textTransform="uppercase"
        autoComplete="off"
        spellCheck={false}
        error={form.errors.code}
        {...form.register('code')}
      />
    </VStack>
  )
}
