import type { ReactNode } from 'react'
import { Alert, Button, Flex, TextField } from '@ui-kit/atoms'
import { AuthScreen } from '../../components/auth-screen'
import { AuthSwitchAction } from '../../components/auth-switch-action'
import { AuthPath } from '../../paths'
import { useForgotPasswordPage } from './hooks/use-forgot-password-page'

export interface ForgotPasswordPageProps {
  /** Override the initial heading (pre-send). The post-send
   *  "Check your email" feedback keeps its built-in copy so the
   *  state change stays unambiguous. */
  title?: ReactNode
  /** Override the initial subheading (pre-send). */
  subtitle?: ReactNode
}

export default function ForgotPasswordPage({
  title = 'Forgot your password?',
  subtitle = 'Enter your email and we’ll send you a reset link.',
}: ForgotPasswordPageProps) {
  const { register, errors, onSubmit, sendPasswordResetEmail, sentTo, reset } = useForgotPasswordPage()

  return (
    <AuthScreen
      align="center"
      action={<AuthSwitchAction prompt="Remembered it?" to={AuthPath.Login} label="Sign in" />}
      title={sentTo ? 'Check your email' : title}
      subtitle={sentTo ? `We sent a password reset link to ${sentTo}. It may take a minute to arrive.` : subtitle}
      alert={
        sendPasswordResetEmail.isError ? (
          <Alert intent="danger">{sendPasswordResetEmail.error.message}</Alert>
        ) : undefined
      }
    >
      {sentTo ? (
        <Flex direction="column" align="stretch" gap="md">
          <Alert intent="success">If an account with that email exists, the link is on its way.</Alert>
          <Button variant="subtle" size="lg" w="full" onClick={reset}>
            Use a different email
          </Button>
        </Flex>
      ) : (
        <Flex as="form" onSubmit={onSubmit} direction="column" align="stretch" gap="md" noValidate>
          <TextField
            label="Email address"
            type="email"
            placeholder="you@example.com"
            autoComplete="email"
            size="lg"
            isRequired
            reserveMessageSpace
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" variant="primary" size="lg" w="full" isLoading={sendPasswordResetEmail.isPending}>
            Send reset link
          </Button>
        </Flex>
      )}
    </AuthScreen>
  )
}
