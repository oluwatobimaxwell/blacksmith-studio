import { VStack } from '@chakra-ui/react'
import { Alert, Button, Flex, PasswordField, TextField } from '@blacksmith/ui-kit'
import { useOwnerForm, type OwnerCredentials } from '../hooks'
import { FieldGroupCard } from './field-group-card'
import { StepActions } from './step-actions'
import { StepHeading } from './step-heading'

interface Props {
  code: string
  index: number
  savedEmail: string
  onDone: (owner: OwnerCredentials | null) => void
  onBack?: () => void
}

/** The owner: the instance's admin and the first workspace's owner. */
export function OwnerStep({ code, index, savedEmail, onDone, onBack }: Props) {
  const form = useOwnerForm(code, onDone)
  return (
    <VStack align="stretch" spacing="xl">
      <StepHeading
        index={index}
        title="Owner account"
        description="This account runs the instance and owns the first workspace. You sign in with it from here on."
        bullets={
          savedEmail ? [`Already made for ${savedEmail}. Fill this in again to change its password.`] : undefined
        }
      />
      <Flex as="form" direction="column" gap="md" w="full" onSubmit={form.submit}>
        <FieldGroupCard>
          <TextField label="Name" value={form.name} onChange={(event) => form.setName(event.target.value)} isRequired />
          <TextField
            label="Email"
            type="email"
            value={form.email}
            error={form.fieldErrors.email?.[0]}
            onChange={(event) => form.setEmail(event.target.value)}
            isRequired
          />
          <PasswordField
            label="Password"
            helper="At least 8 characters."
            value={form.password}
            error={form.fieldErrors.password?.[0]}
            onChange={(event) => form.setPassword(event.target.value)}
            autoComplete="new-password"
            isRequired
          />
        </FieldGroupCard>
        {form.errorMessage && !Object.keys(form.fieldErrors).length && (
          <Alert intent="danger">{form.errorMessage}</Alert>
        )}
        <StepActions onBack={onBack}>
          {savedEmail && (
            <Button variant="subtle" onClick={() => onDone(null)}>
              Keep the account
            </Button>
          )}
          <Button type="submit" variant="primary" isLoading={form.isSaving}>
            Make the account
          </Button>
        </StepActions>
      </Flex>
    </VStack>
  )
}
