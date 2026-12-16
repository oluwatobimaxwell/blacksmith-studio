'use client'

import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { HostingChoice } from '@/data/dedicated/hosting-choice'
import { sendDedicatedSetupMessage } from '@/lib/api'
import { dedicatedErrorText } from '@/lib/dedicated-error-text'
import { type DedicatedSetupForm, dedicatedMessageText } from '@/lib/dedicated-message'

/** The dedicated-setup form: who is asking, for which company, where to host it, and anything else; sent once. */
export function useDedicatedForm() {
  const form = useForm<DedicatedSetupForm>({
    defaultValues: { name: '', email: '', company: '', hosting: HostingChoice.Blacksmith, notes: '', website: '' },
  })
  const send = useMutation({
    mutationFn: (values: DedicatedSetupForm) =>
      sendDedicatedSetupMessage({
        name: values.name.trim(),
        email: values.email.trim(),
        topic: 'studio_dedicated',
        message: dedicatedMessageText(values),
        website: values.website,
      }),
  })

  return {
    register: form.register,
    errors: form.formState.errors,
    hosting: form.watch('hosting'),
    setHosting: (hosting: HostingChoice) => form.setValue('hosting', hosting),
    onSubmit: form.handleSubmit((values) => send.mutate(values)),
    isSending: send.isPending,
    /** The address it was sent from, once it has gone. */
    sentFrom: send.isSuccess ? send.variables?.email : undefined,
    errorText: send.isError ? dedicatedErrorText(send.error) : undefined,
  }
}
