import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { useToast } from '@blacksmith/ui-kit'
import type { User } from '@blacksmith/api'
import { useUpdateMe } from '@/api/hooks/auth'
import { accountSchema, type AccountFormValues } from '../utils/schema'

interface UseAccountFormArgs {
  user: User
}

export interface UseAccountFormResult {
  register: ReturnType<typeof useForm<AccountFormValues>>['register']
  errors: {
    first_name: string | undefined
    last_name: string | undefined
  }
  isDirty: boolean
  isValid: boolean
  isSubmitting: boolean
  submit: () => void
  discard: () => void
}

const toDefaults = (user: User): AccountFormValues => ({
  first_name: user.first_name ?? '',
  last_name: user.last_name ?? '',
})

export function useAccountForm({ user }: UseAccountFormArgs): UseAccountFormResult {
  const toast = useToast()
  const update = useUpdateMe()
  const defaults = useMemo(() => toDefaults(user), [user])

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isValid, dirtyFields },
  } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: defaults,
    mode: 'onChange',
  })

  useEffect(() => {
    reset(defaults)
  }, [defaults, reset])

  const submit = handleSubmit((values) => {
    const body: Partial<AccountFormValues> = {}
    if (dirtyFields.first_name) body.first_name = values.first_name
    if (dirtyFields.last_name) body.last_name = values.last_name

    update.mutate(body, {
      onSuccess: (next) => {
        reset(toDefaults(next))
        toast({ intent: 'success', title: 'Account updated' })
      },
      onError: (err) => {
        toast({
          intent: 'danger',
          title: 'Could not update account',
          description: err instanceof Error ? err.message : 'Try again in a moment.',
        })
      },
    })
  })

  return {
    register,
    errors: {
      first_name: errors.first_name?.message,
      last_name: errors.last_name?.message,
    },
    isDirty,
    isValid,
    isSubmitting: update.isPending,
    submit,
    discard: () => reset(defaults),
  }
}
