import type { ReactNode } from 'react'
import { Alert, Button, Flex, TextField } from '@ui-kit/atoms'
import { AuthScreen } from '../../components/auth-screen'
import { AuthSwitchAction } from '../../components/auth-switch-action'
import { AuthPath } from '../../paths'
import { useResetPasswordPage } from './hooks/use-reset-password-page'

export interface ResetPasswordPageProps {
  /** Override the page heading. */
  title?: ReactNode
  /** Override the subheading below the title. */
  subtitle?: ReactNode
}

export default function ResetPasswordPage({
  title = 'Set a new password',
  subtitle = 'Pick a strong password for your account.',
}: ResetPasswordPageProps) {
  const { register, errors, onSubmit, confirmPasswordReset, missingCode } = useResetPasswordPage()

  return (
    <AuthScreen
      align="center"
      action={<AuthSwitchAction prompt="Remembered it?" to={AuthPath.Login} label="Sign in" />}
      title={title}
      subtitle={subtitle}
      alert={
        missingCode ? (
          <Alert intent="warning">This reset link looks invalid. Request a new one below.</Alert>
        ) : confirmPasswordReset.isError ? (
          <Alert intent="danger">{confirmPasswordReset.error.message}</Alert>
        ) : undefined
      }
    >
      <Flex as="form" onSubmit={onSubmit} direction="column" align="stretch" gap="md" noValidate>
        <TextField
          label="New password"
          type="password"
          placeholder="At least 8 characters"
          autoComplete="new-password"
          size="lg"
          isRequired
          reserveMessageSpace
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField
          label="Confirm new password"
          type="password"
          placeholder="Re-enter the password"
          autoComplete="new-password"
          size="lg"
          isRequired
          reserveMessageSpace
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button
          type="submit"
          variant="primary"
          size="lg"
          w="full"
          isLoading={confirmPasswordReset.isPending}
          isDisabled={missingCode}
        >
          Update password
        </Button>
      </Flex>
    </AuthScreen>
  )
}
