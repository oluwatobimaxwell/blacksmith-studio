'use client'

import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { joinStudioWaitlist, type StudioWaitlistSignup } from '@/lib/api'
import { waitlistErrorText } from '@/lib/waitlist-error-text'

/** The early-access form for the self-hosted download: one email, sent once. The hidden `website` field is a bot trap. */
export function useWaitlistForm() {
  const form = useForm<StudioWaitlistSignup>({
    defaultValues: { email: '', edition: 'self_hosted', website: '' },
  })
  const join = useMutation({ mutationFn: joinStudioWaitlist })

  return {
    register: form.register,
    onSubmit: form.handleSubmit((values) => join.mutate(values)),
    isSending: join.isPending,
    /** The address that joined, once it has. */
    joinedEmail: join.isSuccess ? join.variables?.email : undefined,
    errorText: join.isError ? waitlistErrorText(join.error) : undefined,
  }
}
