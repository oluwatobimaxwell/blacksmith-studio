import { Alert, Button, Card, Container, Flex, Heading, Text, TextField } from '@ui-kit/atoms'
import { useChangePasswordPage } from './hooks/use-change-password-page'

export default function ChangePasswordPage() {
  const { register, errors, onSubmit, changePassword } = useChangePasswordPage()

  return (
    <Container maxW="lg" py="xxxl">
      <Flex direction="column" align="start" gap="xs" mb="xl">
        <Heading as="h1" size="xl" lineHeight="tight">
          Change password
        </Heading>
        <Text variant="muted">Update your password to keep your account secure.</Text>
      </Flex>

      <Card>
        <Flex direction="column" align="stretch" gap="md">
          {changePassword.isError && <Alert intent="danger">{changePassword.error.message}</Alert>}
          {changePassword.isSuccess && <Alert intent="success">Your password has been updated.</Alert>}

          <Flex as="form" onSubmit={onSubmit} direction="column" align="stretch" gap="md" noValidate>
            <TextField
              label="Current password"
              type="password"
              autoComplete="current-password"
              isRequired
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />
            <TextField
              label="New password"
              type="password"
              autoComplete="new-password"
              isRequired
              helper="At least 8 characters."
              error={errors.newPassword?.message}
              {...register('newPassword')}
            />
            <TextField
              label="Confirm new password"
              type="password"
              autoComplete="new-password"
              isRequired
              error={errors.confirm?.message}
              {...register('confirm')}
            />
            <Button type="submit" variant="primary" size="md" w="full" isLoading={changePassword.isPending} mt="xs">
              Update password
            </Button>
          </Flex>
        </Flex>
      </Card>
    </Container>
  )
}
