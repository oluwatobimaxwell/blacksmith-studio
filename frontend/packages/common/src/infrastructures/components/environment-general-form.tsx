import { VStack } from '@chakra-ui/react'
import { Field, Surface, TextField } from '@blacksmith/ui-kit'
import type { EnvironmentGeneralModel } from '../hooks/use-environment-general'
import { EnvironmentBranchField } from './environment-branch-field'
import { EnvironmentTypePicker } from './environment-type-picker'

/** An environment's name, unique in the project, the branch it deploys, and its type picked from what each is for. */
export function EnvironmentGeneralForm({ general }: { general: EnvironmentGeneralModel }) {
  return (
    <form onSubmit={general.submit}>
      <Surface borderRadius="lg" p={{ base: 'md', md: 'lg' }}>
        <VStack align="stretch" spacing="lg">
          <TextField
            label="Name"
            helper="Unique in this project. The switcher and the DevOps teammate call it by this."
            error={general.errors.name}
            {...general.register('name')}
          />
          <EnvironmentBranchField choice={general.choice} field={general.register('branch')} />
          <Field label="Type" helper="What it is for. It sets its mark, and which of the project's deploys go to it.">
            <EnvironmentTypePicker value={general.choice.kind} onChange={general.choice.setKind} />
          </Field>
        </VStack>
      </Surface>
    </form>
  )
}
