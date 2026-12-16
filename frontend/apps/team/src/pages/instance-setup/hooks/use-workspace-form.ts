import { useState, type FormEvent } from 'react'
import { useSaveSetupWorkspace } from '@/api/hooks/instance'

/** The first workspace's name. */
export function useWorkspaceForm(code: string, saved: string, onDone: () => void) {
  const save = useSaveSetupWorkspace(code)
  const [name, setName] = useState(saved)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    save.mutate({ body: { name } }, { onSuccess: onDone })
  }

  return { name, setName, submit, isSaving: save.isPending, error: save.fieldErrors.name?.[0] ?? save.errorMessage }
}
