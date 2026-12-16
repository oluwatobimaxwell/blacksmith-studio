import { useState, type FormEvent } from 'react'
import { useCreateSetupOwner } from '@/api/hooks/instance'
import type { OwnerCredentials } from './use-instance-setup'

/** The owner's account: made once, then kept so the wizard can sign them in at the end. */
export function useOwnerForm(code: string, onDone: (owner: OwnerCredentials) => void) {
  const create = useCreateSetupOwner(code)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const submit = (event: FormEvent) => {
    event.preventDefault()
    create.mutate({ body: { name, email, password } }, { onSuccess: () => onDone({ email, password }) })
  }

  return {
    name,
    setName,
    email,
    setEmail,
    password,
    setPassword,
    submit,
    isSaving: create.isPending,
    fieldErrors: create.fieldErrors,
    errorMessage: create.errorMessage,
  }
}
