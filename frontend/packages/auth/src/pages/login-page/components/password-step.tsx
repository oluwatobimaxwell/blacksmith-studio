import type { UseFormRegister } from 'react-hook-form'
import { Button, Flex, PasswordField } from '@ui-kit/atoms'
import { AuthLink } from '../../../components/auth-link'
import { AuthPath } from '../../../paths'
import { ChosenEmail } from './chosen-email'

interface PasswordStepProps {
  register: UseFormRegister<{ email: string; password: string }>
  email: string
  error?: string
  isPending: boolean
  onChangeEmail: () => void
}

/** The second step of signing in with email: the address given, and its password. */
export function PasswordStep({ register, email, error, isPending, onChangeEmail }: PasswordStepProps) {
  return (
    <>
      <ChosenEmail email={email} onChange={onChangeEmail} />
      <Flex direction="column" align="stretch" gap="sm">
        <PasswordField
          label="Password"
          placeholder="Your password"
          autoComplete="current-password"
          size="md"
          autoFocus
          error={error}
          {...register('password')}
        />
        <AuthLink to={AuthPath.ForgotPassword} alignSelf="flex-end">
          Forgot your password?
        </AuthLink>
      </Flex>
      <Button type="submit" variant="primary" size="md" w="full" isLoading={isPending}>
        Sign in
      </Button>
    </>
  )
}
