import type { UseFormRegister } from 'react-hook-form'
import { Button, TextField } from '@ui-kit/atoms'

interface EmailStepProps {
  register: UseFormRegister<{ email: string; password: string }>
  error?: string
  /** No quick way in sits above it, so this is the page's one white button. */
  isMain: boolean
}

/** The first step of signing in with email: the address alone. */
export function EmailStep({ register, error, isMain }: EmailStepProps) {
  return (
    <>
      <TextField
        label="Email"
        type="email"
        placeholder="you@company.com"
        autoComplete="email"
        size="md"
        error={error}
        {...register('email')}
      />
      <Button type="submit" variant={isMain ? 'primary' : 'secondary'} size="md" w="full">
        Continue with email
      </Button>
    </>
  )
}
