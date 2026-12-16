import { Tag } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Alert, Button, Dialog, SelectField, TextField } from '@blacksmith/ui-kit'
import type { DisciplineForm } from '../hooks'
import { FOCUS_CHOICES } from '../utils'

interface Props {
  form: DisciplineForm
}

/** Making a discipline for the workspace, or changing one of its own: its name, a line on what it is, and whether its
 *  people work on the code, which decides if the agents hand them tickets to build. */
export function DisciplineDialog({ form }: Props) {
  return (
    <Dialog
      isOpen={form.isOpen}
      onClose={form.close}
      size="md"
      icon={<Tag size={18} aria-hidden />}
      title={form.isNew ? 'Add a discipline' : 'Edit discipline'}
      description="People pick it when they join a project, and the agents learn what each person does."
      footer={
        <>
          <Button variant="subtle" onClick={form.close}>
            Cancel
          </Button>
          <Button variant="primary" isDisabled={!form.isReady} isLoading={form.isSaving} onClick={form.submit}>
            {form.isNew ? 'Add discipline' : 'Save'}
          </Button>
        </>
      }
    >
      <VStack align="stretch" spacing="md">
        {form.error && <Alert intent="danger">{form.error}</Alert>}
        <TextField
          label="Name"
          placeholder="Customer Success"
          value={form.values.label}
          onChange={(event) => form.set('label', event.target.value)}
        />
        <TextField
          label="Description"
          placeholder="Keeps customers happy after they sign up."
          helper="Optional. Shown under the discipline when people pick it."
          value={form.values.description}
          onChange={(event) => form.set('description', event.target.value)}
        />
        <SelectField
          label="Work on the code"
          helper="People on the code get tickets to build. Everyone else is kept out of code work."
          value={form.values.focus}
          onChange={(event) => form.set('focus', event.target.value)}
        >
          {FOCUS_CHOICES.map((choice) => (
            <option key={choice.value} value={choice.value}>
              {choice.label}
            </option>
          ))}
        </SelectField>
      </VStack>
    </Dialog>
  )
}
