import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useAuth } from '@blacksmith/auth'
import { useToast } from '@blacksmith/ui-kit'
import { passwordSchema, type PasswordFormValues } from '../utils/schema'

export interface UsePasswordFormResult {
  register: ReturnType<typeof useForm<PasswordFormValues>>['register']
  errors: {
    old_password: string | undefined
    new_password: string | undefined
    confirm_password: string | undefined
  }
  isDirty: boolean
  isValid: boolean
  isSubmitting: boolean
  submit: () => void
  discard: () => void
}

const empty: PasswordFormValues = {
  old_password: '',
  new_password: '',
  confirm_password: '',
}

/**
 * Routes through `useAuth().changePassword`, which reauthenticates
 * the Firebase user and rotates their Firebase password. The Django
 * `/auth/change-password/` endpoint only writes to the local user
 * table (which Firebase users never read from), so it isn't used.
 */
export function usePasswordForm(): UsePasswordFormResult {
  const toast = useToast()
  const { changePassword } = useAuth()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isValid },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: empty,
    mode: 'onChange',
  })

  const submit = handleSubmit((values) => {
    changePassword.mutate(
      {
        currentPassword: values.old_password,
        newPassword: values.new_password,
      },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: 'Password changed',
            description: 'Use your new password the next time you sign in.',
          })
          reset(empty)
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: 'Could not change password',
            description: err instanceof Error ? err.message : 'Check your current password and try again.',
          })
        },
      },
    )
  })

  return {
    register,
    errors: {
      old_password: errors.old_password?.message,
      new_password: errors.new_password?.message,
      confirm_password: errors.confirm_password?.message,
    },
    isDirty,
    isValid,
    isSubmitting: changePassword.isPending,
    submit,
    discard: () => reset(empty),
  }
}
